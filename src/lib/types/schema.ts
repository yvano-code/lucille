export type TuningPresetId =
  | 'standard'
  | 'eb_standard'
  | 'drop_d'
  | 'dadgad'
  | 'open_g'
  | 'open_d';

export interface TuningPreset {
  id: TuningPresetId;
  label: string;
  shortLabel: string;
  strings: [string, string, string, string, string, string];
}

export type VoiceLeadingMode = 'open' | 'mid' | 'upper' | 'auto';
export type WorkspaceViewMode = 'chords' | 'staff' | 'tab' | 'combined_3in1' | 'chord_view';
export type LibraryLayoutMode = 'grid' | 'list';
export type ThemePreference =
  | 'lucille'
  | 'warm-paper'
  | 'acoustic-daylight'
  | 'studio-dark'
  | 'sunburst-vintage';
export type InspectorTab = 'none' | 'theory' | 'parser' | 'mixer' | 'tuner';

export interface ChordVoicing {
  frets: number[]; // -1 = muted, 0 = open, >=1 = relative fret (or absolute when baseFret === 1)
  fingers: number[]; // 0 = open/muted, 1..4 = finger number
  baseFret: number;
  barres: number[];
  capo?: boolean;
  label?: string;
}

export interface MelodyNoteEvent {
  note: string; // Scientific pitch e.g. 'Bb4', 'G4'
  beat: number; // 1-indexed beat within bar (e.g. 1, 2, 2.5, 3, 4)
  durationBeats?: number;
}

export interface ChordCardItem {
  id: string;
  symbol: string;
  romanNumeral?: string;
  pinnedVoicing: boolean;
  voicingIndex: number;
  voicings: ChordVoicing[];
  voicing: ChordVoicing;
  lyric?: string;
  scaleOverride?: string;
  melodyNotes?: MelodyNoteEvent[];
}

export interface ChartSection {
  id: string;
  label: string;
  chords: ChordCardItem[];
}

export interface ChartProject {
  schemaVersion: '1.0.0';
  meta: {
    id: string;
    title: string;
    artist: string;
    bpm: number;
    key: string;
    timeSignature: string;
    createdAt: string;
    updatedAt: string;
  };
  settings: {
    gridColumns: number;
    tuning: [string, string, string, string, string, string];
    tuningPreset: TuningPresetId;
    voiceLeadingMode: VoiceLeadingMode;
    ollamaEnabled: boolean;
    ollamaModel: string;
  };
  theoryContext: {
    keyCenter: string;
    defaultScaleFamily: 'major_mode' | 'melodic_minor' | 'barry_harris';
    showAvoidNotes: boolean;
    showBarryHarrisRoles: boolean;
  };
  sections: ChartSection[];
}

export type SmartViewId = 'all' | 'pinned' | 'recent' | 'unfiled';

export interface FolderRecord {
  id: string;
  name: string;
  color?: string;
  createdAt: string;
  sortOrder: number;
}

export interface ProjectMetadata {
  id: string;
  title: string;
  artist?: string;
  key?: string;
  bpm?: number;
  timeSignature?: string;
  tuningPreset: TuningPresetId;
  folderId: string | null;
  tags: string[];
  pinned: boolean;
  chordCount: number;
  sectionCount: number;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt: string;
  summaryNote?: string;
}
