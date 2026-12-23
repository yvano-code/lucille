import { isTauriRuntime, tauriInvoke } from './storageAdapter';
import { getVoicingsForTuning } from './voicingEngine';
import type {
  ChartProject,
  ChartSection,
  ChordCardItem,
  TuningPresetId,
  VoiceLeadingMode
} from '../types/schema';

export type JsonValidationResult =
  | { ok: true; chart: ChartProject }
  | { ok: false; errors: string[] };

const VALID_TUNING_PRESETS = new Set<TuningPresetId>([
  'standard',
  'eb_standard',
  'drop_d',
  'dadgad',
  'open_g',
  'open_d'
]);

const VALID_VL_MODES = new Set<VoiceLeadingMode>(['open', 'mid', 'upper', 'auto']);

export function serializeChartJson(project: ChartProject): string {
  const clean = JSON.parse(JSON.stringify(project)) as ChartProject;
  clean.meta.updatedAt = new Date().toISOString();
  return JSON.stringify(clean, null, 2);
}

export function validateAndParseChartJson(rawText: string): JsonValidationResult {
  const errors: string[] = [];
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return {
      ok: false,
      errors: [`Invalid JSON syntax: ${err instanceof Error ? err.message : 'parse failed'}`]
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errors: ['Root JSON value must be an object.'] };
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.schemaVersion !== '1.0.0') {
    errors.push('Field "schemaVersion" must equal "1.0.0".');
  }

  const meta = obj.meta as Record<string, unknown> | undefined;
  if (!meta || typeof meta !== 'object') {
    errors.push('Missing required "meta" object.');
  } else if (typeof meta.title !== 'string' || !meta.title.trim()) {
    errors.push('Field "meta.title" must be a non-empty string.');
  }

  const settings = obj.settings as Record<string, unknown> | undefined;
  if (!settings || typeof settings !== 'object') {
    errors.push('Missing required "settings" object.');
  } else if (
    !Array.isArray(settings.tuning) ||
    settings.tuning.length !== 6 ||
    !settings.tuning.every((s) => typeof s === 'string')
  ) {
    errors.push('Field "settings.tuning" must be a 6-string pitch array (e.g. ["E2","A2","D3","G3","B3","E4"]).');
  }

  const rawSections = obj.sections;
  if (!Array.isArray(rawSections) || rawSections.length === 0) {
    errors.push('Field "sections" must be a non-empty array.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const safeMeta = meta as Record<string, unknown>;
  const safeSettings = settings as Record<string, unknown>;
  const tuning = safeSettings.tuning as [string, string, string, string, string, string];
  const tuningPreset: TuningPresetId =
    typeof safeSettings.tuningPreset === 'string' &&
    VALID_TUNING_PRESETS.has(safeSettings.tuningPreset as TuningPresetId)
      ? (safeSettings.tuningPreset as TuningPresetId)
      : 'standard';

  const voiceLeadingMode: VoiceLeadingMode =
    typeof safeSettings.voiceLeadingMode === 'string' &&
    VALID_VL_MODES.has(safeSettings.voiceLeadingMode as VoiceLeadingMode)
      ? (safeSettings.voiceLeadingMode as VoiceLeadingMode)
      : 'auto';

  const sections: ChartSection[] = [];
  (rawSections as unknown[]).forEach((secUnknown, sIdx) => {
    if (!secUnknown || typeof secUnknown !== 'object') {
      errors.push(`sections[${sIdx}] must be an object.`);
      return;
    }
    const sec = secUnknown as Record<string, unknown>;
    if (!Array.isArray(sec.chords)) {
      errors.push(`sections[${sIdx}].chords must be an array.`);
      return;
    }

    const chords: ChordCardItem[] = [];
    sec.chords.forEach((chUnknown, cIdx) => {
      if (!chUnknown || typeof chUnknown !== 'object') {
        errors.push(`sections[${sIdx}].chords[${cIdx}] must be an object.`);
        return;
      }
      const ch = chUnknown as Record<string, unknown>;
      if (typeof ch.symbol !== 'string' || !ch.symbol.trim()) {
        errors.push(`sections[${sIdx}].chords[${cIdx}].symbol must be a non-empty string.`);
        return;
      }

      const vRaw = ch.voicing as Record<string, unknown> | undefined;
      if (
        !vRaw ||
        !Array.isArray(vRaw.frets) ||
        vRaw.frets.length !== 6 ||
        !vRaw.frets.every((f) => typeof f === 'number' && Number.isInteger(f) && f >= -1 && f <= 24)
      ) {
        errors.push(
          `sections[${sIdx}].chords[${cIdx}].voicing.frets must be a 6-integer array in [-1..24].`
        );
        return;
      }

      const baseFret =
        typeof vRaw.baseFret === 'number' && vRaw.baseFret >= 1 ? Math.round(vRaw.baseFret) : 1;
      const fingers =
        Array.isArray(vRaw.fingers) && vRaw.fingers.length === 6
          ? vRaw.fingers.map((n) => (typeof n === 'number' ? n : 0))
          : [0, 0, 0, 0, 0, 0];
      const barres = Array.isArray(vRaw.barres)
        ? vRaw.barres.filter((n): n is number => typeof n === 'number')
        : [];

      const primaryVoicing = {
        frets: vRaw.frets as number[],
        fingers,
        baseFret,
        barres,
        label: typeof vRaw.label === 'string' ? vRaw.label : undefined
      };

      const candidateVoicings = getVoicingsForTuning(ch.symbol, tuning, tuningPreset);
      const matchIdx = candidateVoicings.findIndex(
        (v) =>
          v.baseFret === primaryVoicing.baseFret &&
          v.frets.every((f, i) => f === primaryVoicing.frets[i])
      );

      const voicings =
        matchIdx >= 0 ? candidateVoicings : [primaryVoicing, ...candidateVoicings];
      const voicingIndex = matchIdx >= 0 ? matchIdx : 0;

      chords.push({
        id: typeof ch.id === 'string' && ch.id ? ch.id : `ch-imp-${sIdx}-${cIdx}-${Date.now()}`,
        symbol: ch.symbol.trim(),
        romanNumeral: typeof ch.romanNumeral === 'string' ? ch.romanNumeral : undefined,
        pinnedVoicing: Boolean(ch.pinnedVoicing),
        voicingIndex,
        voicings,
        voicing: voicings[voicingIndex],
        lyric: typeof ch.lyric === 'string' ? ch.lyric : undefined,
        scaleOverride: typeof ch.scaleOverride === 'string' ? ch.scaleOverride : undefined
      });
    });

    sections.push({
      id: typeof sec.id === 'string' && sec.id ? sec.id : `sec-imp-${sIdx}-${Date.now()}`,
      label: typeof sec.label === 'string' && sec.label ? sec.label : `Section ${sIdx + 1}`,
      chords
    });
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const now = new Date().toISOString();
  const rawTheory = (obj.theoryContext as Record<string, unknown> | undefined) ?? {};

  const chart: ChartProject = {
    schemaVersion: '1.0.0',
    meta: {
      id:
        typeof safeMeta.id === 'string' && safeMeta.id.trim()
          ? safeMeta.id.trim()
          : `proj-imp-${Date.now()}`,
      title: (safeMeta.title as string).trim(),
      artist: typeof safeMeta.artist === 'string' ? safeMeta.artist : 'Unknown',
      bpm:
        typeof safeMeta.bpm === 'number' && safeMeta.bpm >= 40 && safeMeta.bpm <= 240
          ? Math.round(safeMeta.bpm)
          : 120,
      key: typeof safeMeta.key === 'string' ? safeMeta.key : 'C major',
      timeSignature:
        typeof safeMeta.timeSignature === 'string' ? safeMeta.timeSignature : '4/4',
      createdAt: typeof safeMeta.createdAt === 'string' ? safeMeta.createdAt : now,
      updatedAt: now
    },
    settings: {
      gridColumns:
        typeof safeSettings.gridColumns === 'number'
          ? Math.max(2, Math.min(6, Math.round(safeSettings.gridColumns)))
          : 4,
      tuning,
      tuningPreset,
      voiceLeadingMode,
      ollamaEnabled: Boolean(safeSettings.ollamaEnabled),
      ollamaModel:
        typeof safeSettings.ollamaModel === 'string' ? safeSettings.ollamaModel : 'llama3.2'
    },
    theoryContext: {
      keyCenter: typeof rawTheory.keyCenter === 'string' ? rawTheory.keyCenter : 'C',
      defaultScaleFamily:
        rawTheory.defaultScaleFamily === 'melodic_minor' ||
        rawTheory.defaultScaleFamily === 'barry_harris'
          ? rawTheory.defaultScaleFamily
          : 'major_mode',
      showAvoidNotes: Boolean(rawTheory.showAvoidNotes),
      showBarryHarrisRoles: Boolean(rawTheory.showBarryHarrisRoles)
    },
    sections
  };

  return { ok: true, chart };
}

export async function exportJsonFile(filename: string, content: string): Promise<boolean> {
  if (isTauriRuntime()) {
    return tauriInvoke<boolean>('export_json_dialog', {
      defaultFilename: filename,
      jsonContent: content
    });
  }
  downloadTextFile(filename, content, 'application/json');
  return true;
}

export async function pickJsonFileTauri(): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  return tauriInvoke<string | null>('import_json_dialog');
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'lucille-chart'
  );
}
