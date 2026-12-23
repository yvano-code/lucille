export interface CompasDefinition {
  id: string;
  name: string;
  timeSignature: string;
  beatsPerBar: number;
  grouping: number[];
  accentBeats: number[]; // 1-indexed accented beats
  subdivisionRate: number; // 1 = quarter, 2 = eighth
}

export const COMPAS_PRESETS: CompasDefinition[] = [
  {
    id: 'standard_4_4',
    name: '4/4 Standard',
    timeSignature: '4/4',
    beatsPerBar: 4,
    grouping: [1, 1, 1, 1],
    accentBeats: [1, 3],
    subdivisionRate: 1
  },
  {
    id: 'waltz_3_4',
    name: '3/4 Waltz',
    timeSignature: '3/4',
    beatsPerBar: 3,
    grouping: [1, 1, 1],
    accentBeats: [1],
    subdivisionRate: 1
  },
  {
    id: 'pasodoble_2_4',
    name: '2/4 Pasodoble',
    timeSignature: '2/4',
    beatsPerBar: 2,
    grouping: [1, 1],
    accentBeats: [1],
    subdivisionRate: 1
  },
  {
    id: 'compound_6_8',
    name: '6/8 Compound',
    timeSignature: '6/8',
    beatsPerBar: 6,
    grouping: [3, 3],
    accentBeats: [1, 4],
    subdivisionRate: 2
  },
  {
    id: 'odd_5_8',
    name: '5/8 (3+2)',
    timeSignature: '5/8',
    beatsPerBar: 5,
    grouping: [3, 2],
    accentBeats: [1, 4],
    subdivisionRate: 2
  },
  {
    id: 'odd_7_8',
    name: '7/8 (2+2+3)',
    timeSignature: '7/8',
    beatsPerBar: 7,
    grouping: [2, 2, 3],
    accentBeats: [1, 3, 5],
    subdivisionRate: 2
  },
  {
    id: 'flamenco_12',
    name: '12/8 Flamenco Compás',
    timeSignature: '12/8',
    beatsPerBar: 12,
    grouping: [3, 3, 2, 2, 2],
    accentBeats: [3, 6, 8, 10, 12],
    subdivisionRate: 2
  }
];

export function getCompasById(id: string): CompasDefinition {
  return COMPAS_PRESETS.find((c) => c.id === id) ?? COMPAS_PRESETS[0];
}
