import { Interval, Note } from 'tonal';
import {
  OFFLINE_PROGRESSION_CATALOG,
  type ProgressionTemplate
} from '../data/progressionCatalog';
import { OFFLINE_SONG_CATALOG, type SongProgressionRecord } from '../data/songCatalog';
import type {
  ChartProject,
  ChartSection,
  ChordCardItem,
  MelodyNoteEvent,
  TuningPresetId,
  VoiceLeadingMode
} from '../types/schema';
import { parseChordTranscript } from './chordParser';
import { applyVoiceLeadingToSections, getVoicingsForTuning } from './voicingEngine';

export interface GenerateChartOptions {
  targetKey?: string;
  tuningPreset: TuningPresetId;
  tuning: [string, string, string, string, string, string];
  voiceLeadingMode: VoiceLeadingMode;
}

function normalizeProgressionTokens(text: string): string {
  return text
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/\bii\s*-\s*v\s*-\s*i\b/g, '251 ii v i')
    .replace(/\biiø7\s*-\s*v7(?:b9|alt)?\s*-\s*i\b/g, 'minor 251 iiø7 v7 i')
    .replace(/\b2\s*-\s*5\s*-\s*1\b/g, '251')
    .replace(/\b2\s+5\s+1\b/g, '251')
    .replace(/\btwo\s+five\s+one\b/g, '251')
    .replace(/\b1\s*-\s*6\s*-\s*2\s*-\s*5\b/g, '1625 turnaround')
    .replace(/\bi\s*-\s*vi\s*-\s*ii\s*-\s*v\b/g, '1625 turnaround')
    .replace(/\b3\s*-\s*6\s*-\s*2\s*-\s*5\b/g, '3625')
    .replace(/\b1\s*-\s*5\s*-\s*6\s*-\s*4\b/g, '1564')
    .replace(/\b1\s*-\s*6\s*-\s*4\s*-\s*5\b/g, '1645')
    .replace(/[-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesAllQueryTokens(haystack: string, query: string): boolean {
  const normQuery = normalizeProgressionTokens(query);
  if (!normQuery) return true;
  const normHay = normalizeProgressionTokens(haystack);
  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.every((tok) => normHay.includes(tok));
}

export function searchSongs(query: string): SongProgressionRecord[] {
  const q = query.trim();
  if (!q) return OFFLINE_SONG_CATALOG;

  return OFFLINE_SONG_CATALOG.filter((song) => {
    const hay = [
      song.title,
      ...(song.aliases ?? []),
      song.artist ?? '',
      song.style.replace(/_/g, ' '),
      song.defaultKey,
      song.form ?? '',
      ...song.tags
    ].join(' ');
    return matchesAllQueryTokens(hay, q);
  });
}

function extractLeadingKeyToken(rawQuery: string): { key: string | null; rest: string } {
  const trimmed = rawQuery.trim();
  const match = trimmed.match(/^([A-G][#b]?m?|[bcdefg][#b]?m?|a[#b]m?|am)\s+(.+)$/);
  if (!match) return { key: null, rest: trimmed };
  const candidate = match[1];
  // Avoid treating English article "a" as key A unless capitalized or qualified (Am, Ab, A#)
  if (candidate === 'a') {
    return { key: null, rest: trimmed };
  }
  const normalized =
    candidate.charAt(0).toUpperCase() + candidate.slice(1).replace(/m$/, '');
  if (Note.chroma(normalized) === undefined) {
    return { key: null, rest: trimmed };
  }
  return { key: normalized, rest: match[2].trim() };
}

export function searchProgressions(query: string): {
  results: ProgressionTemplate[];
  detectedKey: string | null;
} {
  const q = query.trim();
  if (!q) return { results: OFFLINE_PROGRESSION_CATALOG, detectedKey: null };

  const matchList = (needle: string) =>
    OFFLINE_PROGRESSION_CATALOG.filter((prog) => {
      const hay = [
        prog.title,
        prog.roman,
        prog.category,
        prog.defaultKey,
        prog.description,
        ...prog.aliases,
        ...prog.tags
      ].join(' ');
      return matchesAllQueryTokens(hay, needle);
    });

  const { key, rest } = extractLeadingKeyToken(q);
  if (key && rest) {
    const keyedMatches = matchList(rest);
    if (keyedMatches.length > 0) {
      return { results: keyedMatches, detectedKey: key };
    }
  }

  return { results: matchList(q), detectedKey: null };
}

function normalizeRootKey(key: string): string {
  return key.replace(/m$/i, '').trim();
}

export function transposeChordSymbol(symbol: string, semitones: number): string {
  if (semitones === 0) return symbol;
  const interval = Interval.fromSemitones(semitones);
  const parts = symbol.split('/');
  const mainMatch = parts[0].match(/^([A-G][#b]?)(.*)$/);
  if (!mainMatch) return symbol;

  const transposedRoot = Note.simplify(Note.transpose(mainMatch[1], interval));
  const mainResult = `${transposedRoot}${mainMatch[2]}`;

  if (parts[1]) {
    const transposedBass = Note.simplify(Note.transpose(parts[1], interval));
    return `${mainResult}/${transposedBass}`;
  }
  return mainResult;
}

function transposeMelodyEvents(
  events: MelodyNoteEvent[] | undefined,
  semitoneDelta: number
): MelodyNoteEvent[] | undefined {
  if (!events || events.length === 0) return undefined;
  if (semitoneDelta === 0) return events.map((ev) => ({ ...ev }));
  const interval = Interval.fromSemitones(semitoneDelta);
  return events.map((ev) => {
    const raw = Note.transpose(ev.note, interval);
    let midi = Note.midi(raw);
    if (midi !== null) {
      while (midi < 55) midi += 12;
      while (midi > 83) midi -= 12;
      return {
        ...ev,
        note: Note.fromMidi(midi)
      };
    }
    return {
      ...ev,
      note: Note.simplify(raw) || ev.note
    };
  });
}

function buildSectionCardsFromProgression(
  progressionText: string,
  semitoneDelta: number,
  options: GenerateChartOptions,
  idPrefix: string,
  sectionMelody?: MelodyNoteEvent[][]
): ChordCardItem[] {
  const parsed = parseChordTranscript(progressionText);
  const parsedChords = parsed.sections.flatMap((s) => s.chords);

  return parsedChords.map((tok, cIdx) => {
    const symbol = transposeChordSymbol(tok.symbol, semitoneDelta);
    const voicings = getVoicingsForTuning(symbol, options.tuning, options.tuningPreset);
    const melodyNotes = transposeMelodyEvents(sectionMelody?.[cIdx], semitoneDelta);
    return {
      id: `${idPrefix}-${cIdx}`,
      symbol,
      pinnedVoicing: false,
      voicingIndex: 0,
      voicings,
      voicing: voicings[0] ?? {
        frets: [-1, -1, -1, -1, -1, -1],
        fingers: [0, 0, 0, 0, 0, 0],
        baseFret: 1,
        barres: []
      },
      ...(melodyNotes ? { melodyNotes } : {})
    };
  });
}

function resolveKeyDelta(defaultKey: string, targetKey?: string): {
  targetRoot: string;
  semitoneDelta: number;
  displayKey: string;
} {
  const baseRoot = normalizeRootKey(defaultKey);
  const targetRoot = targetKey ? normalizeRootKey(targetKey) : baseRoot;
  const baseChroma = Note.chroma(baseRoot) ?? 0;
  const targetChroma = Note.chroma(targetRoot) ?? baseChroma;
  const semitoneDelta = ((targetChroma - baseChroma) % 12 + 12) % 12;
  const isMinor = /m$/i.test(defaultKey);
  const displayKey = targetKey
    ? isMinor && !/m$/i.test(targetKey)
      ? `${targetRoot} minor`
      : targetKey
    : isMinor
      ? `${baseRoot} minor`
      : `${baseRoot} major`;
  return { targetRoot, semitoneDelta, displayKey };
}

export function getTransposedProgressionChords(
  record: ProgressionTemplate,
  targetKey?: string
): string[] {
  const { semitoneDelta } = resolveKeyDelta(record.defaultKey, targetKey);
  const parsed = parseChordTranscript(record.progression);
  return parsed.sections
    .flatMap((s) => s.chords)
    .map((tok) => transposeChordSymbol(tok.symbol, semitoneDelta));
}

export function generateChartFromProgression(
  record: ProgressionTemplate,
  options: GenerateChartOptions
): ChartProject {
  const { targetRoot, semitoneDelta, displayKey } = resolveKeyDelta(
    record.defaultKey,
    options.targetKey
  );
  const now = new Date().toISOString();
  const stamp = Date.now();
  const cards = buildSectionCardsFromProgression(
    record.progression,
    semitoneDelta,
    options,
    `ch-prog-${stamp}`
  );
  const sections: ChartSection[] = [
    {
      id: `sec-prog-${stamp}`,
      label: `${record.title} (${displayKey})`,
      chords: cards
    }
  ];

  applyVoiceLeadingToSections(sections, options.voiceLeadingMode, options.tuning);

  return {
    schemaVersion: '1.0.0',
    meta: {
      id: `proj-${record.id}-${stamp}`,
      title: semitoneDelta === 0 ? record.title : `${record.title} (${targetRoot})`,
      artist: record.category,
      bpm: record.defaultBpm,
      key: displayKey,
      timeSignature: '4/4',
      createdAt: now,
      updatedAt: now
    },
    settings: {
      gridColumns: 4,
      tuning: [...options.tuning],
      tuningPreset: options.tuningPreset,
      voiceLeadingMode: options.voiceLeadingMode,
      ollamaEnabled: false,
      ollamaModel: 'llama3.2'
    },
    theoryContext: {
      keyCenter: targetRoot,
      defaultScaleFamily: record.tags.includes('jazz') ? 'barry_harris' : 'major_mode',
      showAvoidNotes: false,
      showBarryHarrisRoles: record.tags.includes('jazz')
    },
    sections
  };
}

export function generateChartFromSong(
  record: SongProgressionRecord,
  options: GenerateChartOptions
): ChartProject {
  const { targetRoot, semitoneDelta, displayKey } = resolveKeyDelta(
    record.defaultKey,
    options.targetKey
  );
  const now = new Date().toISOString();
  const stamp = Date.now();

  const sections: ChartSection[] = record.sections.map((sec, sIdx) => ({
    id: `sec-gen-${stamp}-${sIdx}`,
    label: sec.label,
    chords: buildSectionCardsFromProgression(
      sec.progression,
      semitoneDelta,
      options,
      `ch-gen-${stamp}-${sIdx}`,
      sec.melody
    )
  }));

  applyVoiceLeadingToSections(sections, options.voiceLeadingMode, options.tuning);

  return {
    schemaVersion: '1.0.0',
    meta: {
      id: `proj-${record.id}-${stamp}`,
      title: semitoneDelta === 0 ? record.title : `${record.title} (${targetRoot})`,
      artist: record.artist ?? 'Standard',
      bpm: record.defaultBpm,
      key: displayKey,
      timeSignature: record.timeSignature,
      createdAt: now,
      updatedAt: now
    },
    settings: {
      gridColumns: 4,
      tuning: [...options.tuning],
      tuningPreset: options.tuningPreset,
      voiceLeadingMode: options.voiceLeadingMode,
      ollamaEnabled: false,
      ollamaModel: 'llama3.2'
    },
    theoryContext: {
      keyCenter: targetRoot,
      defaultScaleFamily: record.tags.includes('jazz') ? 'barry_harris' : 'major_mode',
      showAvoidNotes: false,
      showBarryHarrisRoles: record.tags.includes('jazz')
    },
    sections
  };
}
