import type { MelodyNoteEvent } from '../types/schema';

export type SongStyle =
  | 'jazz_standard'
  | 'blues'
  | 'bossa_nova'
  | 'rhythm_changes'
  | 'pop_rock'
  | 'folk'
  | 'modal'
  | 'flamenco_spanish';

export interface SongSectionTemplate {
  id: string;
  label: string;
  bars: number;
  progression: string;
  timeSignature?: string;
  melody?: MelodyNoteEvent[][];
}

export interface SongProgressionRecord {
  id: string;
  title: string;
  aliases?: string[];
  artist?: string;
  style: SongStyle;
  defaultKey: string;
  defaultBpm: number;
  timeSignature: string;
  form?: string;
  tags: string[];
  sections: SongSectionTemplate[];
}

function m(...notes: [string, number, number?][]): MelodyNoteEvent[] {
  return notes.map(([note, beat, durationBeats]) =>
    durationBeats !== undefined ? { note, beat, durationBeats } : { note, beat }
  );
}

export const OFFLINE_SONG_CATALOG: SongProgressionRecord[] = [
  {
    id: 'song-autumn-leaves',
    title: 'Autumn Leaves',
    aliases: ['Les Feuilles Mortes', 'minor 251', 'ii-V-i'],
    artist: 'Joseph Kosma',
    style: 'jazz_standard',
    defaultKey: 'Gm',
    defaultBpm: 120,
    timeSignature: '4/4',
    form: 'AABC (32 bars)',
    tags: ['jazz', 'ii-V-I', 'minor', 'minor-251', 'fingerstyle'],
    sections: [
      {
        id: 'al-a1',
        label: 'A1 Section',
        bars: 8,
        progression: '| Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7b9 | Gm6 | Gm7 |',
        melody: [
          m(['G4', 1, 1], ['A4', 2, 1], ['Bb4', 3, 2]),
          m(['Eb5', 1, 2], ['D5', 3, 1], ['C5', 4, 1]),
          m(['D5', 1, 2], ['F4', 3, 1], ['G4', 4, 1]),
          m(['A4', 1, 2], ['C5', 3, 1], ['Bb4', 4, 1]),
          m(['C5', 1, 1], ['Eb4', 2, 1], ['F4', 3, 1], ['G4', 4, 1]),
          m(['A4', 1, 2], ['F#4', 3, 1], ['A4', 4, 1]),
          m(['G4', 1, 3], ['D4', 4, 1]),
          m(['G4', 1, 2], ['Bb4', 3, 2])
        ]
      },
      {
        id: 'al-a2',
        label: 'A2 Section',
        bars: 8,
        progression: '| Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7b9 | Gm6 | Gm7 |',
        melody: [
          m(['G4', 1, 1], ['A4', 2, 1], ['Bb4', 3, 2]),
          m(['Eb5', 1, 2], ['D5', 3, 1], ['C5', 4, 1]),
          m(['D5', 1, 2], ['F4', 3, 1], ['G4', 4, 1]),
          m(['A4', 1, 2], ['C5', 3, 1], ['Bb4', 4, 1]),
          m(['C5', 1, 1], ['Eb4', 2, 1], ['F4', 3, 1], ['G4', 4, 1]),
          m(['A4', 1, 2], ['F#4', 3, 1], ['A4', 4, 1]),
          m(['G4', 1, 3], ['D4', 4, 1]),
          m(['G4', 1, 2], ['F4', 3, 1], ['E4', 4, 1])
        ]
      },
      {
        id: 'al-b',
        label: 'B Section',
        bars: 8,
        progression: '| Am7b5 | D7b9 | Gm7 | Gm7 | Cm7 | F7 | Bbmaj7 | Ebmaj7 |',
        melody: [
          m(['A4', 1, 2], ['C5', 3, 2]),
          m(['D5', 1, 1.5], ['C5', 2.5, 1.5], ['A4', 4, 1]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['G4', 1, 1], ['A4', 2, 1], ['Bb4', 3, 2]),
          m(['C5', 1, 2], ['Eb5', 3, 1], ['D5', 4, 1]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['Bb4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 4])
        ]
      },
      {
        id: 'al-c',
        label: 'C Section',
        bars: 8,
        progression: '| Am7b5 | D7b9 | Gm7 F7 | Em7b5 Eb7 | Am7b5 | D7b9 | Gm6 | % |',
        melody: [
          m(['Eb5', 1, 2], ['C5', 3, 2]),
          m(['D5', 1, 2], ['A4', 3, 2]),
          m(['Bb4', 1, 4]),
          m(['A4', 1, 4]),
          m(['G4', 1, 4]),
          m(['G4', 1, 4]),
          m(['C5', 1, 2], ['Bb4', 3, 1], ['A4', 4, 1]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 4]),
          m(['G4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-misty',
    title: 'Misty',
    aliases: ['Erroll Garner', 'Johnny Mathis', 'chord melody', 'classic ballad'],
    artist: 'Erroll Garner',
    style: 'jazz_standard',
    defaultKey: 'Eb',
    defaultBpm: 72,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['jazz', 'ballad', 'chord-melody', 'classic', 'fingerstyle'],
    sections: [
      {
        id: 'my-a1',
        label: 'A1 Section (Look At Me)',
        bars: 8,
        progression: '| Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Ebmaj7 Cm7 | Fm7 Bb7 | Gm7 C7 | Fm7 Bb7 |',
        melody: [
          m(['Bb4', 1, 1.5], ['G4', 2.5, 2.5]),
          m(['D4', 1, 1.5], ['F4', 2.5, 1.5]),
          m(['G4', 1, 1.5], ['Bb4', 2.5, 1.5]),
          m(['C5', 1, 1.5], ['Bb4', 2.5, 1], ['Ab4', 3.5, 0.5], ['G4', 4, 1]),
          m(['F4', 1, 2], ['Eb4', 3, 2]),
          m(['Eb4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['G4', 1, 2], ['Eb4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2])
        ]
      },
      {
        id: 'my-a2',
        label: 'A2 Section (A Thousand Violins)',
        bars: 8,
        progression: '| Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Ebmaj7 Cm7 | Fm7 Bb7 | Ebmaj7 | % |',
        melody: [
          m(['Bb4', 1, 1.5], ['G4', 2.5, 2.5]),
          m(['D4', 1, 1.5], ['F4', 2.5, 1.5]),
          m(['G4', 1, 1.5], ['Bb4', 2.5, 1.5]),
          m(['C5', 1, 1.5], ['Bb4', 2.5, 1], ['Ab4', 3.5, 0.5], ['G4', 4, 1]),
          m(['F4', 1, 2], ['Eb4', 3, 2]),
          m(['Eb4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['Eb4', 1, 4]),
          m(['Eb4', 1, 3], ['Bb4', 4, 1])
        ]
      },
      {
        id: 'my-b',
        label: 'Bridge (On My Own)',
        bars: 8,
        progression: '| Bbm7 | Eb7 | Abmaj7 | % | Am7 | D7 | Fmaj7 Bb7 | Gm7 C7 |',
        melody: [
          m(['Db5', 1, 1], ['C5', 2, 1], ['Bb4', 3, 1], ['Ab4', 4, 1]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['C5', 1, 3], ['Eb5', 4, 1]),
          m(['C5', 1, 4]),
          m(['D5', 1, 1], ['C5', 2, 1], ['B4', 3, 1], ['A4', 4, 1]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 1], ['G4', 4, 1])
        ]
      },
      {
        id: 'my-a3',
        label: 'Final A Section',
        bars: 8,
        progression: '| Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Ebmaj7 Cm7 | Fm7 Bb7 | Ebmaj7 | % |',
        melody: [
          m(['Bb4', 1, 1.5], ['G4', 2.5, 2.5]),
          m(['D4', 1, 1.5], ['F4', 2.5, 1.5]),
          m(['G4', 1, 1.5], ['Bb4', 2.5, 1.5]),
          m(['C5', 1, 1.5], ['Bb4', 2.5, 1], ['Ab4', 3.5, 0.5], ['G4', 4, 1]),
          m(['F4', 1, 2], ['Eb4', 3, 2]),
          m(['Eb4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['Eb4', 1, 4]),
          m(['Eb4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-isnt-she-lovely',
    title: "Isn't She Lovely",
    aliases: ['Isnt She Lovely', 'Stevie Wonder', 'classic soul'],
    artist: 'Stevie Wonder',
    style: 'pop_rock',
    defaultKey: 'E',
    defaultBpm: 118,
    timeSignature: '4/4',
    form: 'Full 32-Bar Song Form',
    tags: ['classic', 'soul', 'pop', 'fingerstyle', 'chord-melody'],
    sections: [
      {
        id: 'isl-a1',
        label: 'Verse 1 (Isnt She Lovely)',
        bars: 8,
        progression: '| C#m7 | F#7 | B7sus4 | E | C#m7 | F#7 | B7sus4 | E |',
        melody: [
          m(['G#4', 1, 1], ['B4', 2, 1], ['C#5', 3, 1], ['E5', 4, 1]),
          m(['D#5', 1, 1.5], ['C#5', 2.5, 1], ['B4', 3.5, 0.5], ['A#4', 4, 1]),
          m(['B4', 1, 1], ['A4', 2, 1], ['F#4', 3, 1], ['E4', 4, 1]),
          m(['G#4', 1, 3], ['E4', 4, 1]),
          m(['G#4', 1, 1], ['B4', 2, 1], ['C#5', 3, 1], ['E5', 4, 1]),
          m(['D#5', 1, 1.5], ['C#5', 2.5, 1], ['B4', 3.5, 0.5], ['A#4', 4, 1]),
          m(['A4', 1, 1.5], ['F#4', 2.5, 1.5], ['B4', 4, 1]),
          m(['E4', 1, 4])
        ]
      },
      {
        id: 'isl-b1',
        label: 'Turnaround 1 (Made From Love)',
        bars: 8,
        progression: '| A | G#7 | C#m7 | F#7 | B7sus4 | B7 | E | % |',
        melody: [
          m(['C#5', 1, 1.5], ['B4', 2.5, 1.5], ['A4', 4, 1]),
          m(['G#4', 1, 2], ['F#4', 3, 2]),
          m(['E4', 1, 1], ['G#4', 2, 1], ['B4', 3, 1], ['C#5', 4, 1]),
          m(['A#4', 1, 2], ['F#4', 3, 2]),
          m(['F#4', 1, 1], ['A4', 2, 1], ['B4', 3, 2]),
          m(['D#4', 1, 2], ['F#4', 3, 2]),
          m(['E4', 1, 4]),
          m(['G#4', 1, 2], ['B4', 3, 2])
        ]
      },
      {
        id: 'isl-a2',
        label: 'Verse 2 (I Never Thought Through Love)',
        bars: 8,
        progression: '| C#m7 | F#7 | B7sus4 | E | C#m7 | F#7 | B7sus4 | E |',
        melody: [
          m(['B4', 1, 1], ['C#5', 2, 1], ['E5', 3, 2]),
          m(['D#5', 1, 1], ['C#5', 2, 1], ['B4', 3, 1], ['A#4', 4, 1]),
          m(['B4', 1, 1], ['A4', 2, 1], ['F#4', 3, 1], ['E4', 4, 1]),
          m(['G#4', 1, 3], ['E4', 4, 1]),
          m(['G#4', 1, 1], ['B4', 2, 1], ['C#5', 3, 1], ['E5', 4, 1]),
          m(['D#5', 1, 1.5], ['C#5', 2.5, 1], ['B4', 3.5, 0.5], ['A#4', 4, 1]),
          m(['A4', 1, 1.5], ['F#4', 2.5, 1.5], ['B4', 4, 1]),
          m(['E4', 1, 4])
        ]
      },
      {
        id: 'isl-out',
        label: 'Harmonica Turnaround Outro',
        bars: 8,
        progression: '| A | G#7 | C#m7 | F#7 | B7sus4 | B7 | E | % |',
        melody: [
          m(['C#5', 1, 1.5], ['E5', 2.5, 1.5], ['C#5', 4, 1]),
          m(['B4', 1, 1.5], ['G#4', 2.5, 1.5], ['F#4', 4, 1]),
          m(['E4', 1, 1], ['G#4', 2, 1], ['B4', 3, 1], ['C#5', 4, 1]),
          m(['E5', 1, 2], ['C#5', 3, 2]),
          m(['B4', 1, 1.5], ['A4', 2.5, 1.5], ['F#4', 4, 1]),
          m(['G#4', 1, 2], ['F#4', 3, 2]),
          m(['E4', 1, 4]),
          m(['E4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-girl-ipanema',
    title: 'The Girl From Ipanema (Garota de Ipanema)',
    aliases: ['Girl From Ipanema', 'Garota de Ipanema', 'Ipanema', 'Brazilian', 'Bossa Nova in F'],
    artist: 'Antonio Carlos Jobim',
    style: 'bossa_nova',
    defaultKey: 'F',
    defaultBpm: 126,
    timeSignature: '4/4',
    form: 'AABA (40 bars)',
    tags: ['bossa', 'brazilian', 'classic', 'lydian-dominant', 'fingerstyle'],
    sections: [
      {
        id: 'gi-a1',
        label: 'A1 Section (Tall & Tan)',
        bars: 8,
        progression: '| Fmaj7 | % | G7 | % | Gm7 | Gb7 | Fmaj7 | Gb7 |',
        melody: [
          m(['G4', 1, 1.5], ['E4', 2.5, 1], ['E4', 3.5, 0.5], ['D4', 4, 1]),
          m(['G4', 1, 1.5], ['E4', 2.5, 1], ['E4', 3.5, 0.5], ['D4', 4, 1]),
          m(['G4', 1, 1], ['G4', 2, 1], ['E4', 3, 1], ['D4', 4, 1]),
          m(['G4', 1, 1.5], ['E4', 2.5, 1.5], ['D4', 4, 1]),
          m(['F4', 1, 1.5], ['D4', 2.5, 1], ['D4', 3.5, 0.5], ['C4', 4, 1]),
          m(['E4', 1, 1.5], ['C4', 2.5, 1], ['C4', 3.5, 0.5], ['Bb3', 4, 1]),
          m(['C4', 1, 3], ['A3', 4, 1]),
          m(['Db4', 1, 4])
        ]
      },
      {
        id: 'gi-a2',
        label: 'A2 Section (When She Walks)',
        bars: 8,
        progression: '| Fmaj7 | % | G7 | % | Gm7 | Gb7 | Fmaj7 | % |',
        melody: [
          m(['G4', 1, 1.5], ['E4', 2.5, 1], ['E4', 3.5, 0.5], ['D4', 4, 1]),
          m(['G4', 1, 1.5], ['E4', 2.5, 1], ['E4', 3.5, 0.5], ['D4', 4, 1]),
          m(['G4', 1, 1], ['G4', 2, 1], ['E4', 3, 1], ['D4', 4, 1]),
          m(['G4', 1, 1.5], ['E4', 2.5, 1.5], ['D4', 4, 1]),
          m(['F4', 1, 1.5], ['D4', 2.5, 1], ['D4', 3.5, 0.5], ['C4', 4, 1]),
          m(['E4', 1, 1.5], ['C4', 2.5, 1], ['C4', 3.5, 0.5], ['Bb3', 4, 1]),
          m(['C4', 1, 4]),
          m(['F4', 1, 4])
        ]
      },
      {
        id: 'gi-b',
        label: 'Bridge (Oh, How He Watches Her)',
        bars: 16,
        progression: '| Gbmaj7 | % | B7 | % | F#m7 | % | D7 | % | Gm7 | % | Eb7 | % | Am7 | D7b9 | Gm7 | C7 |',
        melody: [
          m(['F4', 1, 2], ['Gb4', 3, 1], ['Ab4', 4, 1]),
          m(['Bb4', 1, 2], ['Ab4', 3, 1], ['Gb4', 4, 1]),
          m(['A4', 1, 2], ['F#4', 3, 1], ['D#4', 4, 1]),
          m(['A4', 1, 4]),
          m(['A4', 1, 2], ['E4', 3, 1], ['C#4', 4, 1]),
          m(['G#4', 1, 2], ['E4', 3, 2]),
          m(['A4', 1, 2], ['F#4', 3, 1], ['D4', 4, 1]),
          m(['C5', 1, 4]),
          m(['Bb4', 1, 2], ['G4', 3, 1], ['F4', 4, 1]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 1], ['Eb4', 4, 1]),
          m(['Db5', 1, 4]),
          m(['C5', 1, 2], ['A4', 3, 1], ['G4', 4, 1]),
          m(['B4', 1, 2], ['A4', 3, 1], ['F#4', 4, 1]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2])
        ]
      },
      {
        id: 'gi-a3',
        label: 'Final A Section',
        bars: 8,
        progression: '| Fmaj7 | % | G7 | % | Gm7 | Gb7 | Fmaj7 | Gb7 |',
        melody: [
          m(['G4', 1, 1.5], ['E4', 2.5, 1], ['E4', 3.5, 0.5], ['D4', 4, 1]),
          m(['G4', 1, 1.5], ['E4', 2.5, 1], ['E4', 3.5, 0.5], ['D4', 4, 1]),
          m(['G4', 1, 1], ['G4', 2, 1], ['E4', 3, 1], ['D4', 4, 1]),
          m(['G4', 1, 1.5], ['E4', 2.5, 1.5], ['D4', 4, 1]),
          m(['F4', 1, 1.5], ['D4', 2.5, 1], ['D4', 3.5, 0.5], ['C4', 4, 1]),
          m(['E4', 1, 1.5], ['C4', 2.5, 1], ['C4', 3.5, 0.5], ['Bb3', 4, 1]),
          m(['C4', 1, 3], ['A3', 4, 1]),
          m(['A4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-blue-bossa',
    title: 'Blue Bossa',
    aliases: ['minor 251', 'ii-V-i bossa', 'Brazilian'],
    artist: 'Kenny Dorham',
    style: 'bossa_nova',
    defaultKey: 'Cm',
    defaultBpm: 132,
    timeSignature: '4/4',
    form: '16-Bar Bossa',
    tags: ['bossa', 'brazilian', 'jazz', 'minor', 'minor-251', 'fingerstyle'],
    sections: [
      {
        id: 'bb-a',
        label: 'A Section',
        bars: 8,
        progression: '| Cm7 | % | Fm7 | % | Dm7b5 | G7b9 | Cm7 | % |',
        melody: [
          m(['G4', 1, 2], ['F4', 3, 1], ['Eb4', 4, 1]),
          m(['D4', 1, 2], ['C4', 3, 2]),
          m(['Bb4', 1, 2], ['Ab4', 3, 1], ['G4', 4, 1]),
          m(['F4', 1, 4]),
          m(['Ab4', 1, 2], ['G4', 3, 1], ['F4', 4, 1]),
          m(['E4', 1, 1.5], ['F4', 2.5, 1.5], ['D4', 4, 1]),
          m(['Eb4', 1, 2], ['D4', 3, 1], ['C4', 4, 1]),
          m(['G4', 1, 4])
        ]
      },
      {
        id: 'bb-b',
        label: 'B Section (Modulation to Db)',
        bars: 8,
        progression: '| Ebm7 | Ab7 | Dbmaj7 | % | Dm7b5 | G7b9 | Cm7 | Dm7b5 G7b9 |',
        melody: [
          m(['Bb4', 1, 2], ['Ab4', 3, 1], ['Gb4', 4, 1]),
          m(['F4', 1, 2], ['Eb4', 3, 2]),
          m(['F4', 1, 2], ['Ab4', 3, 2]),
          m(['C5', 1, 4]),
          m(['Ab4', 1, 2], ['G4', 3, 1], ['F4', 4, 1]),
          m(['D4', 1, 2], ['B3', 3, 2]),
          m(['C4', 1, 4]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['G4', 1, 2], ['B3', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-fly-me-moon',
    title: 'Fly Me To The Moon',
    aliases: ['In Other Words', 'minor 251', 'Frank Sinatra'],
    artist: 'Bart Howard',
    style: 'jazz_standard',
    defaultKey: 'C',
    defaultBpm: 118,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['jazz', 'classic', 'circle-of-fifths', 'minor-251', 'fingerstyle'],
    sections: [
      {
        id: 'fm-a',
        label: 'A Section',
        bars: 8,
        progression: '| Am7 | Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am7 A7 |',
        melody: [
          m(['C5', 1, 1], ['B4', 2, 1], ['A4', 3, 1], ['G4', 4, 1]),
          m(['F4', 1, 1.5], ['G4', 2.5, 1.5], ['A4', 4, 1]),
          m(['C5', 1, 1], ['B4', 2, 1], ['A4', 3, 1], ['G4', 4, 1]),
          m(['E4', 1, 4]),
          m(['A4', 1, 1], ['G4', 2, 1], ['F4', 3, 1], ['E4', 4, 1]),
          m(['D4', 1, 1.5], ['E4', 2.5, 1.5], ['F4', 4, 1]),
          m(['A4', 1, 1], ['G#4', 2, 1], ['F4', 3, 1], ['E4', 4, 1]),
          m(['C4', 1, 4]),
          m(['C#4', 1, 2], ['E4', 3, 2])
        ]
      },
      {
        id: 'fm-b',
        label: 'B Section',
        bars: 8,
        progression: '| Dm7 | G7 | Cmaj7 | Em7 A7 | Dm7 | G7 | Cmaj7 | Bm7b5 E7 |',
        melody: [
          m(['D4', 1, 1], ['A4', 2, 2], ['A4', 4, 1]),
          m(['C5', 1, 2], ['B4', 3, 2]),
          m(['G4', 1, 4]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 1], ['A4', 2, 2], ['A4', 4, 1]),
          m(['C5', 1, 2], ['B4', 3, 2]),
          m(['C5', 1, 4]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G#4', 1, 2], ['E4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-georgia-on-my-mind',
    title: 'Georgia On My Mind',
    aliases: ['Ray Charles', 'Hoagy Carmichael', 'classic ballad'],
    artist: 'Hoagy Carmichael',
    style: 'jazz_standard',
    defaultKey: 'F',
    defaultBpm: 68,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['classic', 'jazz', 'ballad', 'soul', 'fingerstyle'],
    sections: [
      {
        id: 'geo-a',
        label: 'A Section',
        bars: 8,
        progression: '| Fmaj7 | A7 | Dm7 | Bb7 | Fmaj7 D7 | Gm7 C7 | Am7 D7 | Gm7 C7 |',
        melody: [
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['F4', 1, 1.5], ['A4', 2.5, 1.5], ['C5', 4, 1]),
          m(['D5', 1, 2], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['F#4', 1, 2], ['D4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['C5', 1, 4])
        ]
      },
      {
        id: 'geo-b',
        label: 'Bridge',
        bars: 8,
        progression: '| Dm7 | Gm7 | Dm7 | Bb7 | Dm7 | G7 | Gm7 | C7 |',
        melody: [
          m(['D5', 1, 2], ['A4', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['D4', 3, 2]),
          m(['F4', 1, 2], ['A4', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['Bb4', 1, 2], ['D5', 3, 2]),
          m(['C5', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-wonderful-world',
    title: 'What A Wonderful World',
    aliases: ['Louis Armstrong', 'classic ballad'],
    artist: 'Louis Armstrong',
    style: 'jazz_standard',
    defaultKey: 'F',
    defaultBpm: 74,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['classic', 'ballad', 'fingerstyle', 'beginner'],
    sections: [
      {
        id: 'www-a',
        label: 'A Section',
        bars: 8,
        progression: '| F | Am | Bb | Am | Gm7 | F | A7 | Dm |',
        melody: [
          m(['C4', 1, 1], ['F4', 2, 1], ['A4', 3, 2]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['D5', 1, 2], ['Bb4', 3, 2]),
          m(['C5', 1, 4]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['F4', 1, 4])
        ]
      },
      {
        id: 'www-b',
        label: 'Bridge',
        bars: 8,
        progression: '| C7 | F | C7 | F | Dm | C | Dm | Gm7 C7 |',
        melody: [
          m(['C4', 1, 1], ['G4', 2, 1], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['C4', 1, 1], ['G4', 2, 1], ['Bb4', 3, 2]),
          m(['A4', 1, 4]),
          m(['D5', 1, 2], ['A4', 3, 2]),
          m(['C5', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['D4', 3, 2]),
          m(['E4', 1, 2], ['C4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-moon-river',
    title: 'Moon River',
    aliases: ['Henry Mancini', 'waltz', 'classic'],
    artist: 'Henry Mancini',
    style: 'jazz_standard',
    defaultKey: 'C',
    defaultBpm: 92,
    timeSignature: '3/4',
    form: '3/4 Waltz Ballad',
    tags: ['classic', 'waltz', 'ballad', 'fingerstyle'],
    sections: [
      {
        id: 'mr-a',
        label: 'A Section',
        bars: 8,
        progression: '| Cmaj7 | Am7 | Fmaj7 | Cmaj7 | Fmaj7 | Cmaj7 | Bm7b5 | E7 |',
        melody: [
          m(['G4', 1, 3]),
          m(['E5', 1, 1.5], ['D5', 2.5, 1.5]),
          m(['C5', 1, 2], ['B4', 3, 1]),
          m(['A4', 1, 1.5], ['G4', 2.5, 1.5]),
          m(['F4', 1, 2], ['G4', 3, 1]),
          m(['E4', 1, 3]),
          m(['D4', 1, 2], ['F4', 3, 1]),
          m(['E4', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-just-the-two-of-us',
    title: 'Just The Two Of Us',
    aliases: ['Bill Withers', 'Grover Washington', 'soul classic'],
    artist: 'Bill Withers',
    style: 'pop_rock',
    defaultKey: 'Fm',
    defaultBpm: 96,
    timeSignature: '4/4',
    form: '8-Bar Soul Groove',
    tags: ['classic', 'soul', 'rnb', 'fingerstyle'],
    sections: [
      {
        id: 'jt-a',
        label: 'Main Groove',
        bars: 8,
        progression: '| Dbmaj7 | C7 | Fm7 | Eb7 Abmaj7 | Dbmaj7 | C7 | Fm7 | % |',
        melody: [
          m(['F4', 1, 1], ['Ab4', 2, 1], ['C5', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['Eb4', 1, 2], ['Ab4', 3, 2]),
          m(['F4', 1, 1], ['Ab4', 2, 1], ['C5', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 4]),
          m(['C5', 1, 2], ['Ab4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-sunny',
    title: 'Sunny',
    aliases: ['Bobby Hebb', 'soul classic', 'minor'],
    artist: 'Bobby Hebb',
    style: 'pop_rock',
    defaultKey: 'Am',
    defaultBpm: 118,
    timeSignature: '4/4',
    form: '16-Bar Classic',
    tags: ['classic', 'soul', 'minor', 'fingerstyle'],
    sections: [
      {
        id: 'sun-a',
        label: 'Verse',
        bars: 8,
        progression: '| Am7 | C7 | Fmaj7 | Bm7b5 E7 | Am7 | C7 | Fmaj7 | Bb7 |',
        melody: [
          m(['E4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['E4', 1, 2], ['G#4', 3, 2]),
          m(['A4', 1, 2], ['C5', 3, 2]),
          m(['E5', 1, 2], ['D5', 3, 2]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['D5', 1, 2], ['Bb4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-black-orpheus',
    title: 'Black Orpheus (Manhã de Carnaval)',
    aliases: ['Manha de Carnaval', 'minor 251', 'Brazilian', 'Bossa'],
    artist: 'Luiz Bonfá',
    style: 'bossa_nova',
    defaultKey: 'Am',
    defaultBpm: 112,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['bossa', 'brazilian', 'minor', 'minor-251', 'fingerstyle'],
    sections: [
      {
        id: 'bo-a',
        label: 'A Section',
        bars: 8,
        progression: '| Am7 | Bm7b5 E7b9 | Am7 | Bm7b5 E7b9 | Am7 Dm7 | G7 Cmaj7 | Fmaj7 | Bm7b5 E7b9 |',
        melody: [
          m(['E4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G#4', 1, 2], ['E4', 3, 2]),
          m(['A4', 1, 2], ['E4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['E4', 1, 2], ['G#4', 3, 2]),
          m(['E4', 1, 2], ['C5', 3, 2]),
          m(['D5', 1, 2], ['A4', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 4])
        ]
      },
      {
        id: 'bo-b',
        label: 'B Section',
        bars: 8,
        progression: '| Am7 | Bm7b5 E7b9 | Am7 | Em7b5 A7b9 | Dm7 | G7 | Cmaj7 | Bm7b5 E7b9 |',
        melody: [
          m(['E4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['F4', 3, 2]),
          m(['G#4', 1, 2], ['E4', 3, 2]),
          m(['A4', 1, 2], ['E4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['C#5', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['D4', 3, 2]),
          m(['E4', 1, 4]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-corcovado',
    title: 'Corcovado (Quiet Nights)',
    aliases: ['Quiet Nights of Quiet Stars', 'Brazilian', 'Bossa'],
    artist: 'Antonio Carlos Jobim',
    style: 'bossa_nova',
    defaultKey: 'C',
    defaultBpm: 114,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['bossa', 'brazilian', 'jazz', 'ii-V-I', 'fingerstyle'],
    sections: [
      {
        id: 'cor-a',
        label: 'A Section',
        bars: 8,
        progression: '| Am6 | % | Abdim7 | % | Gm7 | C7 | Fmaj7 | % |',
        melody: [
          m(['E4', 1, 2], ['F#4', 3, 2]),
          m(['E4', 1, 2], ['C4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['B3', 1, 4]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 2], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['E4', 3, 2]),
          m(['F4', 1, 4])
        ]
      },
      {
        id: 'cor-b',
        label: 'B Section',
        bars: 8,
        progression: '| Fm7 | Bb7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Bm7b5 E7b9 |',
        melody: [
          m(['Eb4', 1, 2], ['Ab4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['G4', 1, 2], ['B4', 3, 2]),
          m(['A4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['B4', 3, 2]),
          m(['C5', 1, 4]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G#4', 1, 2], ['E4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-wave',
    title: 'Wave',
    aliases: ['Vou Te Contar', 'Brazilian', 'Bossa'],
    artist: 'Antonio Carlos Jobim',
    style: 'bossa_nova',
    defaultKey: 'D',
    defaultBpm: 122,
    timeSignature: '4/4',
    form: 'AABA (44 bars)',
    tags: ['bossa', 'brazilian', 'jazz', 'chromatic', 'fingerstyle'],
    sections: [
      {
        id: 'wv-a',
        label: 'A Section',
        bars: 12,
        progression: '| Dmaj7 | Bbdim7 | Am7 | D7 | Gmaj7 | Gm6 | F#7 | B7 | E7 | A7 | Dmaj7 | Em7 A7 |',
        melody: [
          m(['A4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['A#4', 1, 2], ['F#4', 3, 2]),
          m(['A4', 1, 2], ['F#4', 3, 2]),
          m(['G#4', 1, 2], ['E4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['F#4', 1, 4]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['C#5', 3, 2])
        ]
      },
      {
        id: 'wv-b',
        label: 'Bridge',
        bars: 8,
        progression: '| Dm7 | G7 | Cmaj7 | % | Cm7 | F7 | Bbmaj7 | Em7 A7 |',
        melody: [
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['B4', 1, 4]),
          m(['G4', 1, 2], ['Eb4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['C#5', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-desafinado',
    title: 'Desafinado (Slightly Out of Tune)',
    aliases: ['Brazilian', 'Bossa Nova', 'Jobim'],
    artist: 'Antonio Carlos Jobim',
    style: 'bossa_nova',
    defaultKey: 'F',
    defaultBpm: 132,
    timeSignature: '4/4',
    form: 'ABAC (68 bars)',
    tags: ['bossa', 'brazilian', 'jazz', 'fingerstyle'],
    sections: [
      {
        id: 'des-a',
        label: 'A Section',
        bars: 8,
        progression: '| Fmaj7 | % | G7 | % | Gm7 | C7 | Am7b5 | D7b9 |',
        melody: [
          m(['C4', 1, 1], ['D4', 2, 1], ['E4', 3, 1], ['G4', 4, 1]),
          m(['F4', 1, 2], ['E4', 3, 1], ['D4', 4, 1]),
          m(['F4', 1, 2], ['B3', 3, 2]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['A4', 1, 2], ['G4', 3, 1], ['F4', 4, 1]),
          m(['E4', 1, 2], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['G4', 3, 2]),
          m(['F#4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-chega-de-saudade',
    title: 'Chega de Saudade (No More Blues)',
    aliases: ['No More Blues', 'Brazilian', 'Bossa Nova', 'Choro'],
    artist: 'Antonio Carlos Jobim',
    style: 'bossa_nova',
    defaultKey: 'Dm',
    defaultBpm: 144,
    timeSignature: '4/4',
    form: 'AB (Minor to Major)',
    tags: ['bossa', 'brazilian', 'samba', 'minor', 'fingerstyle'],
    sections: [
      {
        id: 'cds-a',
        label: 'A Section (Minor)',
        bars: 8,
        progression: '| Dm7 | E7 | Em7b5 | A7b9 | Dm7 | Bb7 | Em7b5 | A7b9 |',
        melody: [
          m(['A4', 1, 1], ['G4', 2, 1], ['F4', 3, 1], ['E4', 4, 1]),
          m(['G#4', 1, 2], ['B4', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['E4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['C#4', 1, 2], ['A4', 3, 2])
        ]
      },
      {
        id: 'cds-b',
        label: 'B Section (D Major)',
        bars: 8,
        progression: '| Dmaj7 | B7 | Em7 | A7 | F#m7 | B7 | Em7 | A7 |',
        melody: [
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['D#4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 2], ['B4', 3, 2]),
          m(['C#5', 1, 2], ['A4', 3, 2]),
          m(['A4', 1, 2], ['F#4', 3, 2]),
          m(['B4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['A4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-one-note-samba',
    title: 'Samba de Uma Nota Só (One Note Samba)',
    aliases: ['One Note Samba', 'Brazilian', 'Bossa', 'Samba'],
    artist: 'Antonio Carlos Jobim',
    style: 'bossa_nova',
    defaultKey: 'Bb',
    defaultBpm: 148,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['bossa', 'brazilian', 'samba', 'fingerstyle'],
    sections: [
      {
        id: 'ons-a',
        label: 'A Section',
        bars: 8,
        progression: '| Dm7 | Db7 | Cm7 | B7 | Dm7 | Db7 | Cm7 | B7 |',
        melody: [
          m(['F4', 1, 1], ['F4', 2, 1], ['F4', 3, 1], ['F4', 4, 1]),
          m(['F4', 1, 1], ['F4', 2, 1], ['F4', 3, 1], ['F4', 4, 1]),
          m(['F4', 1, 1], ['F4', 2, 1], ['F4', 3, 1], ['F4', 4, 1]),
          m(['F4', 1, 2], ['Eb4', 3, 2]),
          m(['Bb4', 1, 1], ['Bb4', 2, 1], ['Bb4', 3, 1], ['Bb4', 4, 1]),
          m(['Bb4', 1, 1], ['Bb4', 2, 1], ['Bb4', 3, 1], ['Bb4', 4, 1]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-mas-que-nada',
    title: 'Mas Que Nada',
    aliases: ['Jorge Ben', 'Brazilian Samba', 'Samba'],
    artist: 'Jorge Ben Jor',
    style: 'bossa_nova',
    defaultKey: 'Fm',
    defaultBpm: 118,
    timeSignature: '4/4',
    form: '8-Bar Brazilian Samba',
    tags: ['brazilian', 'samba', 'bossa', 'minor', 'fingerstyle'],
    sections: [
      {
        id: 'mqn-a',
        label: 'Chorus Groove',
        bars: 8,
        progression: '| Fm7 | Bb7 | Fm7 | Bb7 | Fm7 | Db7 C7 | Fm7 | C7 |',
        melody: [
          m(['C5', 1, 1], ['Eb5', 2, 1], ['C5', 3, 2]),
          m(['Bb4', 1, 2], ['Ab4', 3, 2]),
          m(['C5', 1, 1], ['Eb5', 2, 1], ['C5', 3, 2]),
          m(['Bb4', 1, 2], ['Ab4', 3, 2]),
          m(['F4', 1, 1], ['Ab4', 2, 1], ['Bb4', 3, 1], ['C5', 4, 1]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['F4', 1, 4]),
          m(['G4', 1, 2], ['E4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-spanish-romance',
    title: 'Romance Anónimo (Spanish Romance)',
    aliases: ['Spanish Romance', 'Jeux Interdits', 'Spanish Guitar', 'Classical Spanish'],
    artist: 'Spanish Traditional',
    style: 'flamenco_spanish',
    defaultKey: 'Em',
    defaultBpm: 94,
    timeSignature: '3/4',
    form: 'Spanish Fingerstyle Etude',
    tags: ['spanish', 'flamenco', 'classical', 'fingerstyle', 'minor'],
    sections: [
      {
        id: 'sr-a',
        label: 'Part I (E Minor)',
        bars: 8,
        progression: '| Em | % | Em | B7 | Am | % | B7 | Em |',
        melody: [
          m(['B4', 1, 1], ['B4', 2, 1], ['B4', 3, 1]),
          m(['B4', 1, 1], ['A4', 2, 1], ['G4', 3, 1]),
          m(['G4', 1, 1], ['F#4', 2, 1], ['E4', 3, 1]),
          m(['E4', 1, 1], ['G4', 2, 1], ['B4', 3, 1]),
          m(['E5', 1, 1], ['E5', 2, 1], ['E5', 3, 1]),
          m(['E5', 1, 1], ['D5', 2, 1], ['C5', 3, 1]),
          m(['B4', 1, 1], ['A4', 2, 1], ['F#4', 3, 1]),
          m(['E4', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-recuerdos-alhambra',
    title: 'Recuerdos de la Alhambra (Study in Am)',
    aliases: ['Tarrega', 'Alhambra', 'Spanish Guitar', 'Classical Spanish'],
    artist: 'Francisco Tárrega',
    style: 'flamenco_spanish',
    defaultKey: 'Am',
    defaultBpm: 84,
    timeSignature: '3/4',
    form: 'Spanish Tremolo Study',
    tags: ['spanish', 'classical', 'fingerstyle', 'minor'],
    sections: [
      {
        id: 'rec-a',
        label: 'A Minor Theme',
        bars: 8,
        progression: '| Am | Dm | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am |',
        melody: [
          m(['E5', 1, 1], ['E5', 2, 1], ['E5', 3, 1]),
          m(['F5', 1, 1], ['E5', 2, 1], ['D5', 3, 1]),
          m(['D5', 1, 1], ['C5', 2, 1], ['B4', 3, 1]),
          m(['C5', 1, 2], ['E4', 3, 1]),
          m(['A4', 1, 1], ['B4', 2, 1], ['C5', 3, 1]),
          m(['D5', 1, 2], ['B4', 3, 1]),
          m(['G#4', 1, 2], ['B4', 3, 1]),
          m(['A4', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-entre-dos-aguas',
    title: 'Entre Dos Aguas (Rumba Flamenca)',
    aliases: ['Paco de Lucia', 'Rumba', 'Spanish', 'Flamenco'],
    artist: 'Paco de Lucía Style',
    style: 'flamenco_spanish',
    defaultKey: 'Em',
    defaultBpm: 122,
    timeSignature: '4/4',
    form: 'Rumba Flamenca Vamp',
    tags: ['flamenco', 'spanish', 'rumba', 'latin', 'fingerstyle'],
    sections: [
      {
        id: 'eda-a',
        label: 'Rumba Groove',
        bars: 8,
        progression: '| Em7 | A7 | Em7 | A7 | C7 | B7 | Em7 | % |',
        melody: [
          m(['E4', 1, 1], ['G4', 2, 1], ['B4', 3, 2]),
          m(['A4', 1, 1], ['G4', 2, 1], ['F#4', 3, 2]),
          m(['E4', 1, 1], ['G4', 2, 1], ['B4', 3, 2]),
          m(['C#5', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 1.5], ['E4', 2.5, 1.5], ['C4', 4, 1]),
          m(['F#4', 1, 2], ['D#4', 3, 2]),
          m(['E4', 1, 4]),
          m(['B4', 1, 2], ['G4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-besame-mucho',
    title: 'Bésame Mucho',
    aliases: ['Besame Mucho', 'Spanish Bolero', 'Latin'],
    artist: 'Consuelo Velázquez',
    style: 'flamenco_spanish',
    defaultKey: 'Dm',
    defaultBpm: 94,
    timeSignature: '4/4',
    form: 'AABA Latin Bolero',
    tags: ['spanish', 'bolero', 'latin', 'minor', 'fingerstyle'],
    sections: [
      {
        id: 'bm-a',
        label: 'A Section',
        bars: 8,
        progression: '| Dm | % | Gm | % | Dm | A7b9 | Dm | % |',
        melody: [
          m(['D4', 1, 1], ['D4', 2, 1], ['E4', 3, 1], ['F4', 4, 1]),
          m(['A4', 1, 2], ['G4', 3, 2]),
          m(['G4', 1, 1], ['G4', 2, 1], ['A4', 3, 1], ['Bb4', 4, 1]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['D4', 1, 4]),
          m(['A4', 1, 2], ['F4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-malaguena',
    title: 'Malagueña (Spanish Phrygian)',
    aliases: ['Malaguena', 'Spanish', 'Flamenco', 'Phrygian'],
    artist: 'Spanish Traditional',
    style: 'flamenco_spanish',
    defaultKey: 'Am',
    defaultBpm: 112,
    timeSignature: '3/4',
    form: 'Spanish Phrygian Theme',
    tags: ['flamenco', 'spanish', 'phrygian', 'fingerstyle'],
    sections: [
      {
        id: 'mal-a',
        label: 'Main Theme',
        bars: 8,
        progression: '| Am | G | F | E | Am | G | F | E |',
        melody: [
          m(['E4', 1, 1], ['A4', 2, 1], ['C5', 3, 1]),
          m(['B4', 1, 1], ['G4', 2, 1], ['B4', 3, 1]),
          m(['A4', 1, 1], ['F4', 2, 1], ['A4', 3, 1]),
          m(['G#4', 1, 2], ['E4', 3, 1]),
          m(['E4', 1, 1], ['C5', 2, 1], ['E5', 3, 1]),
          m(['D5', 1, 1], ['B4', 2, 1], ['G4', 3, 1]),
          m(['C5', 1, 1], ['A4', 2, 1], ['F4', 3, 1]),
          m(['G#4', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-solea-compas',
    title: 'Soleá Compás (E Phrygian)',
    aliases: ['Solea', 'Flamenco 12', 'Spanish', 'Phrygian'],
    artist: 'Flamenco Traditional',
    style: 'flamenco_spanish',
    defaultKey: 'E',
    defaultBpm: 102,
    timeSignature: '12/8',
    form: '12-Beat Flamenco Compás',
    tags: ['flamenco', 'spanish', 'phrygian-dominant', 'fingerstyle'],
    sections: [
      {
        id: 'solc-a',
        label: 'Por Arriba (E Phrygian)',
        bars: 8,
        progression: '| Fmaj7 | E | Fmaj7 | E | Dm | C | Bbmaj7 | E |',
        melody: [
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G#4', 1, 2], ['E4', 3, 2]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['G#4', 1, 4]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['E4', 1, 2], ['C4', 3, 2]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-andalusian',
    title: 'Andalusian Cadence (Flamenco)',
    aliases: ['Spanish', 'Flamenco', 'Hit The Road Jack'],
    artist: 'Spanish Traditional',
    style: 'flamenco_spanish',
    defaultKey: 'Am',
    defaultBpm: 112,
    timeSignature: '4/4',
    form: '4-Bar Loop',
    tags: ['flamenco', 'spanish', 'phrygian-dominant', 'fingerstyle'],
    sections: [
      {
        id: 'an-a',
        label: 'Andalusian Loop',
        bars: 4,
        progression: '| Am | G | F | E7 |',
        melody: [
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G#4', 1, 2], ['E4', 3, 2])
        ]
      },
      {
        id: 'an-b',
        label: 'Phrygian Tension',
        bars: 4,
        progression: '| E | F | G | F |',
        melody: [
          m(['G#4', 1, 2], ['B4', 3, 2]),
          m(['A4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['D5', 3, 2]),
          m(['C5', 1, 2], ['A4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-all-the-things',
    title: 'All The Things You Are',
    artist: 'Jerome Kern',
    style: 'jazz_standard',
    defaultKey: 'Ab',
    defaultBpm: 128,
    timeSignature: '4/4',
    form: 'ABCD (36 bars)',
    tags: ['jazz', 'ii-V-I', 'guide-tones'],
    sections: [
      { id: 'at-a', label: 'A Section', bars: 8, progression: '| Fm7 | Bbm7 | Eb7 | Abmaj7 | Dbmaj7 | G7 | Cmaj7 | % |' },
      { id: 'at-b', label: 'B Section', bars: 8, progression: '| Cm7 | Fm7 | Bb7 | Ebmaj7 | Abmaj7 | D7 | Gmaj7 | % |' },
      { id: 'at-c', label: 'Bridge', bars: 8, progression: '| Am7 | D7 | Gmaj7 | % | F#m7b5 | B7 | Emaj7 | C7#5 |' }
    ]
  },
  {
    id: 'song-giant-steps',
    title: 'Giant Steps',
    artist: 'John Coltrane',
    style: 'jazz_standard',
    defaultKey: 'B',
    defaultBpm: 200,
    timeSignature: '4/4',
    form: '16-Bar Coltrane Cycle',
    tags: ['jazz', 'coltrane', 'bebop'],
    sections: [
      { id: 'gs-a', label: 'A — Major Thirds', bars: 8, progression: '| Bmaj7 D7 | Gmaj7 Bb7 | Ebmaj7 | Am7 D7 | Gmaj7 Bb7 | Ebmaj7 F#7 | Bmaj7 | Fm7 Bb7 |' },
      { id: 'gs-b', label: 'B — ii–V Resolutions', bars: 8, progression: '| Ebmaj7 | Am7 D7 | Gmaj7 | C#m7 F#7 | Bmaj7 | Fm7 Bb7 | Ebmaj7 | C#m7 F#7 |' }
    ]
  },
  {
    id: 'song-so-what',
    title: 'So What',
    artist: 'Miles Davis',
    style: 'modal',
    defaultKey: 'Dm',
    defaultBpm: 136,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['modal', 'dorian', 'quartal'],
    sections: [
      { id: 'sw-a', label: 'A — D Dorian', bars: 8, progression: '| Dm11 | % | % | % | Dm11 | % | % | % |' },
      { id: 'sw-b', label: 'B — Eb Dorian', bars: 8, progression: '| Ebm11 | % | % | % | Ebm11 | % | % | % |' }
    ]
  },
  {
    id: 'song-stella-by-starlight',
    title: 'Stella By Starlight',
    aliases: ['minor 251', 'Victor Young'],
    artist: 'Victor Young',
    style: 'jazz_standard',
    defaultKey: 'Bb',
    defaultBpm: 124,
    timeSignature: '4/4',
    form: 'ABCA (32 bars)',
    tags: ['jazz', 'ii-V-I', 'minor-251'],
    sections: [
      { id: 'st-a', label: 'A Section', bars: 8, progression: '| Em7b5 | A7b9 | Cm7 | F7 | Fm7 | Bb7 | Ebmaj7 | Ab7 |' },
      { id: 'st-b', label: 'B Section', bars: 8, progression: '| Bbmaj7 | Em7b5 A7b9 | Dm7 | Bbm7 Eb7 | Fmaj7 | Em7b5 A7b9 | Am7b5 | D7b9 |' },
      { id: 'st-c', label: 'C Section', bars: 8, progression: '| G7 | % | Cm7 | % | Ab7 | % | Bbmaj7 | % |' },
      { id: 'st-d', label: 'Ending', bars: 8, progression: '| Em7b5 | A7b9 | Dm7b5 | G7b9 | Cm7b5 | F7b9 | Bbmaj7 | % |' }
    ]
  },
  {
    id: 'song-solar',
    title: 'Solar',
    aliases: ['minor 251', 'Chuck Wayne'],
    artist: 'Miles Davis',
    style: 'jazz_standard',
    defaultKey: 'Cm',
    defaultBpm: 152,
    timeSignature: '4/4',
    form: '12-Bar Jazz Form',
    tags: ['jazz', 'bebop', 'ii-V-I', 'minor'],
    sections: [
      { id: 'sol-a', label: '12-Bar Chorus', bars: 12, progression: '| Cm7 | % | Gm7 | C7 | Fmaj7 | % | Fm7 | Bb7 | Ebmaj7 | Ebm7 Ab7 | Dbmaj7 | Dm7b5 G7b9 |' }
    ]
  },
  {
    id: 'song-softly-morning-sunrise',
    title: 'Softly, As In A Morning Sunrise',
    aliases: ['minor 251', 'minor turnaround'],
    artist: 'Sigmund Romberg',
    style: 'jazz_standard',
    defaultKey: 'Cm',
    defaultBpm: 148,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['jazz', 'minor', 'minor-251', 'turnaround'],
    sections: [
      { id: 'sm-a', label: 'A Section', bars: 8, progression: '| Cm7 | Dm7b5 G7b9 | Cm7 | Dm7b5 G7b9 | Cm7 | Dm7b5 G7b9 | Cm7 | Dm7b5 G7b9 |' },
      { id: 'sm-b', label: 'B Section (Bridge)', bars: 8, progression: '| Ebmaj7 | Ab7 | Dbmaj7 | Dm7b5 G7b9 | Cm7 | F7 | Dm7b5 | G7b9 |' }
    ]
  },
  {
    id: 'song-beautiful-love',
    title: 'Beautiful Love',
    aliases: ['minor 251'],
    artist: 'Victor Young',
    style: 'jazz_standard',
    defaultKey: 'Dm',
    defaultBpm: 132,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['jazz', 'minor', 'minor-251', 'ii-V-I'],
    sections: [
      { id: 'blv-a', label: 'A Section', bars: 8, progression: '| Em7b5 | A7b9 | Dm7 | % | Gm7 | C7 | Fmaj7 | Em7b5 A7b9 |' },
      { id: 'blv-b', label: 'B Section', bars: 8, progression: '| Dm7 | % | Gm7 | % | Bb7 | A7b9 | Dm7 | Em7b5 A7b9 |' }
    ]
  },
  {
    id: 'song-summertime',
    title: 'Summertime',
    aliases: ['Porgy and Bess', 'minor blues'],
    artist: 'George Gershwin',
    style: 'jazz_standard',
    defaultKey: 'Am',
    defaultBpm: 88,
    timeSignature: '4/4',
    form: '16-Bar Standard',
    tags: ['jazz', 'ballad', 'minor', 'minor-251', 'fingerstyle'],
    sections: [
      {
        id: 'sum-a',
        label: 'A Section',
        bars: 8,
        progression: '| Am6 | E7b9 | Am6 | E7b9 | Am7 | A7 | Dm7 | F7 |',
        melody: [
          m(['E4', 1, 2], ['C4', 3, 2]),
          m(['E4', 1, 4]),
          m(['D4', 1, 1], ['C4', 2, 1], ['D4', 3, 1], ['E4', 4, 1]),
          m(['C4', 1, 2], ['A3', 3, 2]),
          m(['E4', 1, 4]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['D4', 1, 4]),
          m(['C4', 1, 2], ['A3', 3, 2])
        ]
      },
      {
        id: 'sum-b',
        label: 'B Section',
        bars: 8,
        progression: '| E7 | % | Am7 | D7 | Cmaj7 Am7 | Bm7b5 E7b9 | Am6 | Bm7b5 E7b9 |',
        melody: [
          m(['B3', 1, 4]),
          m(['E4', 1, 2], ['C4', 3, 2]),
          m(['E4', 1, 2], ['C4', 3, 2]),
          m(['D4', 1, 2], ['E4', 3, 2]),
          m(['C4', 1, 2], ['G4', 3, 2]),
          m(['A3', 1, 2], ['E4', 3, 2]),
          m(['B3', 1, 2], ['D4', 3, 2]),
          m(['G#3', 1, 2], ['B3', 3, 2]),
          m(['A3', 1, 4]),
          m(['D4', 1, 2], ['B3', 3, 2]),
          m(['E4', 1, 2], ['C4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-tune-up',
    title: 'Tune Up',
    aliases: ['251 workout', 'ii-V-I'],
    artist: 'Miles Davis',
    style: 'jazz_standard',
    defaultKey: 'D',
    defaultBpm: 168,
    timeSignature: '4/4',
    form: '16-Bar ii–V–I Study',
    tags: ['jazz', 'ii-V-I', 'practice', 'bebop'],
    sections: [
      { id: 'tu-a', label: 'Descending ii–V–I Cycles', bars: 16, progression: '| Em7 | A7 | Dmaj7 | % | Dm7 | G7 | Cmaj7 | % | Cm7 | F7 | Bbmaj7 | % | Em7 | F7 | Bbmaj7 | A7 |' }
    ]
  },
  {
    id: 'song-satin-doll',
    title: 'Satin Doll',
    artist: 'Duke Ellington',
    style: 'jazz_standard',
    defaultKey: 'C',
    defaultBpm: 112,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['jazz', 'swing', 'ii-V-I'],
    sections: [
      { id: 'sd-a', label: 'A Section', bars: 8, progression: '| Dm7 G7 | Dm7 G7 | Em7 A7 | Em7 A7 | Am7 D7 | Abm7 Db7 | Cmaj7 | A7 |' },
      { id: 'sd-b', label: 'Bridge', bars: 8, progression: '| Gm7 | C7 | Fmaj7 | % | Am7 | D7 | G7 | % |' }
    ]
  },
  {
    id: 'song-take-the-a-train',
    title: "Take The 'A' Train",
    artist: 'Billy Strayhorn',
    style: 'jazz_standard',
    defaultKey: 'C',
    defaultBpm: 158,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['jazz', 'swing', 'lydian-dominant'],
    sections: [
      { id: 'atrain-a', label: 'A Section', bars: 8, progression: '| Cmaj7 | % | D7 | % | Dm7 | G7 | Cmaj7 | Dm7 G7 |' },
      { id: 'atrain-b', label: 'Bridge', bars: 8, progression: '| Fmaj7 | % | % | % | D7 | % | Dm7 | G7 |' }
    ]
  },
  {
    id: 'song-another-you',
    title: 'There Will Never Be Another You',
    aliases: ['Another You', 'minor 251'],
    artist: 'Harry Warren',
    style: 'jazz_standard',
    defaultKey: 'Eb',
    defaultBpm: 154,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['jazz', 'swing', 'ii-V-I', 'minor-251'],
    sections: [
      { id: 'ay-a', label: 'A Section', bars: 8, progression: '| Ebmaj7 | % | Dm7b5 | G7b9 | Cm7 | % | Bbm7 | Eb7 |' },
      { id: 'ay-b', label: 'B Section', bars: 8, progression: '| Abmaj7 | Db7 | Ebmaj7 | Cm7 | F7 | % | Fm7 | Bb7 |' }
    ]
  },
  {
    id: 'song-rhythm-changes',
    title: 'Rhythm Changes (Bb)',
    aliases: ['I Got Rhythm', 'Oleo', 'Anthropology'],
    artist: 'George Gershwin',
    style: 'rhythm_changes',
    defaultKey: 'Bb',
    defaultBpm: 180,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['jazz', 'bebop', 'turnaround'],
    sections: [
      { id: 'rc-a', label: 'A Section', bars: 8, progression: '| Bbmaj7 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 | Fm7 Bb7 | Ebmaj7 Edim7 | Cm7 F7 | Bbmaj7 |' },
      { id: 'rc-b', label: 'B Section (Bridge)', bars: 8, progression: '| D7 | % | G7 | % | C7 | % | F7 | % |' }
    ]
  },
  {
    id: 'song-12bar-blues-a',
    title: '12-Bar Blues in A',
    artist: 'Traditional Blues',
    style: 'blues',
    defaultKey: 'A',
    defaultBpm: 100,
    timeSignature: '4/4',
    form: '12-Bar Blues',
    tags: ['blues', 'pentatonic', 'shuffle'],
    sections: [
      { id: 'bl-a', label: '12-Bar Chorus', bars: 12, progression: '| A7 | D7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7 |' }
    ]
  },
  {
    id: 'song-jazz-blues-f',
    title: 'Jazz Blues in F',
    aliases: ['Billies Bounce', 'Now Is The Time'],
    artist: 'Bebop Standard',
    style: 'blues',
    defaultKey: 'F',
    defaultBpm: 138,
    timeSignature: '4/4',
    form: '12-Bar Jazz Blues',
    tags: ['jazz', 'blues', 'ii-V-I'],
    sections: [
      { id: 'jb-f', label: '12-Bar Chorus', bars: 12, progression: '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | Am7 D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |' }
    ]
  },
  {
    id: 'song-thrill-is-gone',
    title: 'The Thrill Is Gone (Minor Blues)',
    aliases: ['BB King', 'Lucille', 'minor blues'],
    artist: 'B.B. King',
    style: 'blues',
    defaultKey: 'Bm',
    defaultBpm: 90,
    timeSignature: '4/4',
    form: '12-Bar Minor Blues',
    tags: ['blues', 'minor', 'lucille'],
    sections: [
      { id: 'tig-a', label: '12-Bar Minor Blues', bars: 12, progression: '| Bm7 | % | % | % | Em7 | % | Bm7 | % | G7 | F#7 | Bm7 | F#7 |' }
    ]
  },
  {
    id: 'song-mr-pc',
    title: 'Mr. P.C.',
    aliases: ['minor blues', 'Coltrane'],
    artist: 'John Coltrane',
    style: 'blues',
    defaultKey: 'Cm',
    defaultBpm: 210,
    timeSignature: '4/4',
    form: '12-Bar Minor Blues',
    tags: ['jazz', 'blues', 'minor', 'bebop'],
    sections: [
      { id: 'mpc-a', label: '12-Bar Chorus', bars: 12, progression: '| Cm7 | % | % | % | Fm7 | % | Cm7 | % | Ab7 | G7 | Cm7 | G7 |' }
    ]
  },
  {
    id: 'song-stormy-monday',
    title: 'Stormy Monday (Blues in G)',
    aliases: ['Call It Stormy Monday', 'T-Bone Walker'],
    artist: 'T-Bone Walker',
    style: 'blues',
    defaultKey: 'G',
    defaultBpm: 68,
    timeSignature: '12/8',
    form: '12-Bar Slow Blues',
    tags: ['blues', 'slow-blues', 'jazz-blues'],
    sections: [
      { id: 'stm-a', label: '12-Bar Slow Blues', bars: 12, progression: '| G7 | C9 | G7 | G7 | C9 | % | G7 | Am7 Bm7 Bbm7 | Am7 | D9 | G7 C9 | G7 D9 |' }
    ]
  },
  {
    id: 'song-maiden-voyage',
    title: 'Maiden Voyage',
    artist: 'Herbie Hancock',
    style: 'modal',
    defaultKey: 'D',
    defaultBpm: 116,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['modal', 'sus4', 'quartal'],
    sections: [
      { id: 'mv-a', label: 'A Section', bars: 8, progression: '| D7sus4 | % | % | % | F7sus4 | % | % | % |' },
      { id: 'mv-b', label: 'Bridge', bars: 8, progression: '| Eb7sus4 | % | % | % | C#m7 | % | % | % |' }
    ]
  },
  {
    id: 'song-little-wing-ballad',
    title: 'Little Wing (Em Ballad Form)',
    aliases: ['Hendrix', 'Em Ballad'],
    artist: 'Jimi Hendrix Style',
    style: 'pop_rock',
    defaultKey: 'Em',
    defaultBpm: 72,
    timeSignature: '4/4',
    form: '8-Bar Rock Ballad',
    tags: ['rock', 'ballad', 'guitar-hero'],
    sections: [
      { id: 'lw-a', label: 'Verse Cycle', bars: 8, progression: '| Em | G | Am | Em | Bm | Bb Am | C D | G F C D |' }
    ]
  },
  {
    id: 'song-pop-axis',
    title: 'Axis Progression (I–V–vi–IV)',
    artist: 'Pop / Rock Standard',
    style: 'pop_rock',
    defaultKey: 'C',
    defaultBpm: 108,
    timeSignature: '4/4',
    form: '4-Bar Chorus',
    tags: ['pop', 'rock', 'beginner'],
    sections: [
      { id: 'ax-a', label: 'Chorus', bars: 4, progression: '| C | G | Am | F |' }
    ]
  },
  {
    id: 'song-christmas-song',
    title: 'The Christmas Song (Chestnuts Roasting)',
    aliases: ['Chestnuts Roasting On An Open Fire', 'Mel Torme', 'Nat King Cole', 'xmas', 'holiday'],
    artist: 'Mel Tormé & Robert Wells',
    style: 'jazz_standard',
    defaultKey: 'Eb',
    defaultBpm: 68,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['christmas', 'xmas', 'holiday', 'jazz', 'ballad', 'fingerstyle'],
    sections: [
      {
        id: 'cs-a1',
        label: 'A1 Section (Chestnuts Roasting)',
        bars: 8,
        progression: '| Ebmaj7 | Fm7 Bb7 | Ebmaj7 Ab7 | Gm7 C7 | Fm7 Bb7 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 |',
        melody: [
          m(['Eb4', 1, 2], ['Bb4', 3, 2]),
          m(['Ab4', 1, 2], ['G4', 3, 1], ['F4', 4, 1]),
          m(['Eb4', 1, 4]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['C5', 1, 2], ['Eb5', 3, 2]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['Bb4', 1, 4]),
          m(['G4', 1, 4]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['Eb4', 1, 4])
        ]
      },
      {
        id: 'cs-b',
        label: 'Bridge (Tiny Tots With Their Eyes All Aglow)',
        bars: 8,
        progression: '| Bbm7 | Eb7 | Abmaj7 | % | Abm7 | Db7 | Ebmaj7 | Bb7 |',
        melody: [
          m(['Db5', 1, 1], ['C5', 2, 1], ['Bb4', 3, 1], ['Ab4', 4, 1]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['C5', 1, 3], ['Eb5', 4, 1]),
          m(['C5', 1, 4]),
          m(['B4', 1, 1], ['Bb4', 2, 1], ['Ab4', 3, 1], ['Gb4', 4, 1]),
          m(['F4', 1, 2], ['Ab4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2])
        ]
      },
      {
        id: 'cs-a2',
        label: 'Final A (Merry Christmas To You)',
        bars: 8,
        progression: '| Ebmaj7 | Fm7 Bb7 | Ebmaj7 Ab7 | Gm7 C7 | Fm7 Bb7 | Gm7 C7 | Ebmaj7 | % |',
        melody: [
          m(['Eb4', 1, 2], ['Bb4', 3, 2]),
          m(['Ab4', 1, 2], ['G4', 3, 1], ['F4', 4, 1]),
          m(['Eb4', 1, 4]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['C5', 1, 2], ['Eb5', 3, 2]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['Bb4', 1, 4]),
          m(['G4', 1, 4]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['D4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['Eb5', 1, 4]),
          m(['Eb4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-merry-little-christmas',
    title: 'Have Yourself A Merry Little Christmas',
    aliases: ['Judy Garland', 'Frank Sinatra', 'Christmas ballad', 'xmas', 'holiday'],
    artist: 'Hugh Martin & Ralph Blane',
    style: 'jazz_standard',
    defaultKey: 'C',
    defaultBpm: 66,
    timeSignature: '4/4',
    form: 'AABA (24 bars)',
    tags: ['christmas', 'xmas', 'holiday', 'jazz', 'ballad', 'fingerstyle'],
    sections: [
      {
        id: 'mlc-a1',
        label: 'A1 Section',
        bars: 8,
        progression: '| Cmaj7 Am7 | Dm7 G7 | Cmaj7 Am7 | Dm7 G7 | Cmaj7 Am7 | Dm7 G7 | Cmaj7 | E7 |',
        melody: [
          m(['C4', 1, 2], ['E4', 3, 2]),
          m(['G4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 1.5], ['A4', 2.5, 1.5], ['G4', 4, 1]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['C4', 1, 2], ['E4', 3, 2]),
          m(['G4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 4]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['C5', 1, 2], ['E5', 3, 2]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['C5', 1, 4]),
          m(['B4', 1, 2], ['G#4', 3, 2])
        ]
      },
      {
        id: 'mlc-b',
        label: 'Bridge (Here We Are As In Olden Days)',
        bars: 8,
        progression: '| Fmaj7 | Em7 | Dm7 | G7 | Am7 | D7 | Dm7 | G7 |',
        melody: [
          m(['A4', 1, 2], ['F4', 3, 1], ['G4', 4, 1]),
          m(['A4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 2], ['E4', 3, 1], ['D4', 4, 1]),
          m(['G4', 1, 4]),
          m(['C5', 1, 2], ['B4', 3, 1], ['A4', 4, 1]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2]),
          m(['D4', 1, 2], ['B3', 3, 2])
        ]
      },
      {
        id: 'mlc-a2',
        label: 'Final A (Someday Soon We All Will Be Together)',
        bars: 8,
        progression: '| Cmaj7 Am7 | Dm7 G7 | Cmaj7 Am7 | Dm7 G7 | Fmaj7 | Dm7 G7 | Cmaj7 | % |',
        melody: [
          m(['C4', 1, 2], ['E4', 3, 2]),
          m(['G4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2]),
          m(['D4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['C5', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['G4', 1, 2], ['B4', 3, 2]),
          m(['C5', 1, 4]),
          m(['C5', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-white-christmas',
    title: 'White Christmas',
    aliases: ['Irving Berlin', 'Bing Crosby', 'xmas', 'holiday'],
    artist: 'Irving Berlin',
    style: 'jazz_standard',
    defaultKey: 'C',
    defaultBpm: 76,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['christmas', 'xmas', 'holiday', 'jazz', 'classic', 'fingerstyle'],
    sections: [
      {
        id: 'wc-a',
        label: 'A Section (Im Dreaming Of A White Christmas)',
        bars: 8,
        progression: '| Cmaj7 | Dm7 G7 | Fmaj7 | G7 | Cmaj7 | Dm7 G7 | Cmaj7 | G7 |',
        melody: [
          m(['E4', 1, 4]),
          m(['F4', 1, 2], ['E4', 3, 2]),
          m(['D#4', 1, 2], ['E4', 3, 2]),
          m(['F4', 1, 4]),
          m(['F#4', 1, 2], ['G4', 3, 2]),
          m(['G4', 1, 1.5], ['A4', 2.5, 1.5], ['B4', 4, 1]),
          m(['C5', 1, 1.5], ['D5', 2.5, 1.5], ['C5', 4, 1]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 4]),
          m(['D4', 1, 2], ['E4', 3, 2])
        ]
      },
      {
        id: 'wc-b',
        label: 'B Section (Where The Treetops Glisten)',
        bars: 8,
        progression: '| Cmaj7 | C7 | Fmaj7 | Fm6 | Cmaj7 | A7 | Dm7 | G7 |',
        melody: [
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['C5', 1, 3], ['Bb4', 4, 1]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['G4', 1, 4]),
          m(['A4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['G4', 1, 2], ['B4', 3, 2])
        ]
      },
      {
        id: 'wc-c',
        label: 'C Section (May Your Days Be Merry & Bright)',
        bars: 8,
        progression: '| Cmaj7 | Dm7 G7 | Fmaj7 | G7 | Cmaj7 | Fmaj7 G7 | Cmaj7 | % |',
        melody: [
          m(['E4', 1, 4]),
          m(['F4', 1, 2], ['E4', 3, 2]),
          m(['D4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['G4', 3, 2]),
          m(['G4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['D5', 3, 2]),
          m(['C5', 1, 4]),
          m(['C5', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-silent-night',
    title: 'Silent Night (Stille Nacht)',
    aliases: ['Stille Nacht', 'Noche de Paz', 'Christmas Carol', '3/4 waltz', 'xmas', 'holiday'],
    artist: 'Franz Xaver Gruber',
    style: 'folk',
    defaultKey: 'C',
    defaultBpm: 74,
    timeSignature: '3/4',
    form: '12-Bar 3/4 Waltz',
    tags: ['christmas', 'xmas', 'holiday', 'waltz', 'acoustic', 'fingerstyle'],
    sections: [
      {
        id: 'sn-a',
        label: '3/4 Carol Melody',
        bars: 12,
        progression: '| C | % | G7 | C | F | C | F | C | G7 | % | C | G7 C |',
        melody: [
          m(['G4', 1, 1.5], ['A4', 2.5, 0.5], ['G4', 3, 1]),
          m(['E4', 1, 3]),
          m(['D5', 1, 2], ['D5', 3, 1]),
          m(['B4', 1, 3]),
          m(['A4', 1, 2], ['A4', 3, 1]),
          m(['C5', 1, 1.5], ['B4', 2.5, 0.5], ['A4', 3, 1]),
          m(['A4', 1, 2], ['A4', 3, 1]),
          m(['G4', 1, 1.5], ['A4', 2.5, 0.5], ['G4', 3, 1]),
          m(['D5', 1, 2], ['D5', 3, 1]),
          m(['F5', 1, 1.5], ['D5', 2.5, 0.5], ['B4', 3, 1]),
          m(['C5', 1, 3]),
          m(['G4', 1, 1.5], ['F4', 2.5, 0.5], ['D4', 3, 1]),
          m(['C4', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-winter-wonderland',
    title: 'Winter Wonderland',
    aliases: ['Walking in a Winter Wonderland', 'Sleigh bells ring', 'xmas', 'holiday'],
    artist: 'Felix Bernard & Richard B. Smith',
    style: 'jazz_standard',
    defaultKey: 'Eb',
    defaultBpm: 114,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['christmas', 'xmas', 'holiday', 'winter', 'jazz', 'swing', 'fingerstyle'],
    sections: [
      {
        id: 'ww-a1',
        label: 'A1 Section (Sleigh Bells Ring)',
        bars: 8,
        progression: '| Ebmaj7 | % | Bb7 | % | Fm7 Bb7 | Fm7 Bb7 | Ebmaj7 | Bb7 |',
        melody: [
          m(['Bb4', 1, 2], ['Bb4', 3, 1], ['G4', 4, 1]),
          m(['Bb4', 1, 4]),
          m(['Ab4', 1, 2], ['Ab4', 3, 1], ['F4', 4, 1]),
          m(['Ab4', 1, 4]),
          m(['G4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 2], ['F4', 3, 2]),
          m(['Eb4', 1, 2], ['G4', 3, 2]),
          m(['Ab4', 1, 2], ['Bb4', 3, 2]),
          m(['Eb4', 1, 4]),
          m(['Bb4', 1, 2], ['G4', 3, 2])
        ]
      },
      {
        id: 'ww-b',
        label: 'Bridge (In The Meadow We Can Build A Snowman)',
        bars: 8,
        progression: '| G | D7 | G | D7 | Bb | F7 | Bb | Bb7 |',
        melody: [
          m(['B4', 1, 1], ['G4', 2, 1], ['B4', 3, 1], ['D5', 4, 1]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['D5', 1, 4]),
          m(['D5', 1, 1], ['Bb4', 2, 1], ['D5', 3, 1], ['F5', 4, 1]),
          m(['Eb5', 1, 2], ['C5', 3, 2]),
          m(['D5', 1, 2], ['Bb4', 3, 2]),
          m(['Bb4', 1, 2], ['Ab4', 3, 2])
        ]
      },
      {
        id: 'ww-a2',
        label: 'Final A (Walking In A Winter Wonderland)',
        bars: 8,
        progression: '| Ebmaj7 | % | Bb7 | % | Fm7 Bb7 | Fm7 Bb7 | Ebmaj7 | % |',
        melody: [
          m(['Bb4', 1, 2], ['Bb4', 3, 1], ['G4', 4, 1]),
          m(['Bb4', 1, 4]),
          m(['Ab4', 1, 2], ['Ab4', 3, 1], ['F4', 4, 1]),
          m(['Ab4', 1, 4]),
          m(['G4', 1, 2], ['Eb4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['G4', 1, 2], ['Eb4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['Eb4', 1, 4]),
          m(['Eb4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-jingle-bell-rock',
    title: 'Jingle Bell Rock',
    aliases: ['Bobby Helms', 'Christmas rock', 'xmas', 'holiday'],
    artist: 'Bobby Helms',
    style: 'pop_rock',
    defaultKey: 'D',
    defaultBpm: 122,
    timeSignature: '4/4',
    form: '16-Bar Swing/Rockabilly',
    tags: ['christmas', 'xmas', 'holiday', 'swing', 'rockabilly', 'fingerstyle'],
    sections: [
      {
        id: 'jbr-a',
        label: 'Verse (Jingle Bell Swing)',
        bars: 8,
        progression: '| D | Dmaj7 | D6 | Dmaj7 | Em7 | A7 | Em7 | A7 |',
        melody: [
          m(['B4', 1, 1], ['B4', 2, 1], ['B4', 3, 2]),
          m(['A4', 1, 1], ['A4', 2, 1], ['A4', 3, 2]),
          m(['G4', 1, 1], ['A4', 2, 1], ['F#4', 3, 2]),
          m(['A4', 1, 4]),
          m(['G4', 1, 1], ['A4', 2, 1], ['B4', 3, 2]),
          m(['G4', 1, 1], ['A4', 2, 1], ['E4', 3, 2]),
          m(['F#4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 4])
        ]
      },
      {
        id: 'jbr-b',
        label: 'Chorus (What A Bright Time)',
        bars: 8,
        progression: '| D | % | D7 | % | G | Gm | D A7 | D |',
        melody: [
          m(['B4', 1, 1], ['B4', 2, 1], ['B4', 3, 2]),
          m(['A4', 1, 1], ['A4', 2, 1], ['A4', 3, 2]),
          m(['F#4', 1, 2], ['G4', 3, 1], ['A4', 4, 1]),
          m(['C5', 1, 4]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['D4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-feliz-navidad',
    title: 'Feliz Navidad',
    aliases: ['Jose Feliciano', 'Spanish Christmas', 'Prospero Ano', 'New Year', 'xmas', 'holiday'],
    artist: 'José Feliciano',
    style: 'bossa_nova',
    defaultKey: 'D',
    defaultBpm: 144,
    timeSignature: '4/4',
    form: '16-Bar Latin Holiday Standard',
    tags: ['christmas', 'xmas', 'new-year', 'holiday', 'spanish', 'latin', 'fingerstyle'],
    sections: [
      {
        id: 'fn-a',
        label: 'Chorus (Feliz Navidad / Próspero Año)',
        bars: 8,
        progression: '| G | A7 | D | Bm | G | A7 | D | % |',
        melody: [
          m(['D4', 1, 1], ['G4', 2, 1], ['G4', 3, 1], ['F#4', 4, 1]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['F#4', 1, 4]),
          m(['D4', 1, 2], ['B4', 3, 2]),
          m(['G4', 1, 1], ['G4', 2, 1], ['F#4', 3, 1], ['G4', 4, 1]),
          m(['E4', 1, 2], ['A4', 3, 2]),
          m(['F#4', 1, 4]),
          m(['D4', 1, 4])
        ]
      },
      {
        id: 'fn-b',
        label: 'Verse (I Wanna Wish You A Merry Christmas)',
        bars: 8,
        progression: '| G | A7 | D | Bm | G | A7 | D | % |',
        melody: [
          m(['B4', 1, 1], ['B4', 2, 1], ['B4', 3, 1], ['A4', 4, 1]),
          m(['G4', 1, 1], ['A4', 2, 1], ['E4', 3, 2]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['B4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 1], ['B4', 2, 1], ['D5', 3, 1], ['C#5', 4, 1]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['D5', 1, 4]),
          m(['A4', 1, 2], ['F#4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-auld-lang-syne',
    title: "Auld Lang Syne (New Year's Classic)",
    aliases: ['New Year', 'New Years Eve', 'New Years', 'Should auld acquaintance', 'holiday'],
    artist: 'Robert Burns / Traditional',
    style: 'folk',
    defaultKey: 'F',
    defaultBpm: 84,
    timeSignature: '4/4',
    form: '16-Bar New Year Standard',
    tags: ['new-year', 'new-years', 'holiday', 'folk', 'classic', 'fingerstyle'],
    sections: [
      {
        id: 'als-a',
        label: 'Verse (Should Auld Acquaintance)',
        bars: 8,
        progression: '| F | C7 | Dm | Bb | F | C7 | Bb C7 | F |',
        melody: [
          m(['F4', 1, 1.5], ['F4', 2.5, 0.5], ['F4', 3, 1], ['A4', 4, 1]),
          m(['G4', 1, 1.5], ['F4', 2.5, 0.5], ['G4', 3, 1], ['A4', 4, 1]),
          m(['F4', 1, 1.5], ['F4', 2.5, 0.5], ['A4', 3, 1], ['C5', 4, 1]),
          m(['D5', 1, 3], ['D5', 4, 1]),
          m(['C5', 1, 1.5], ['A4', 2.5, 0.5], ['A4', 3, 1], ['F4', 4, 1]),
          m(['G4', 1, 1.5], ['F4', 2.5, 0.5], ['G4', 3, 1], ['A4', 4, 1]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['D4', 1, 2], ['C4', 3, 2]),
          m(['F4', 1, 4])
        ]
      },
      {
        id: 'als-b',
        label: 'Chorus (For Auld Lang Syne)',
        bars: 8,
        progression: '| F | C7 | Dm | Bb | F | C7 | Bb C7 | F |',
        melody: [
          m(['D5', 1, 2], ['C5', 3, 1], ['A4', 4, 1]),
          m(['G4', 1, 1.5], ['F4', 2.5, 0.5], ['G4', 3, 1], ['A4', 4, 1]),
          m(['D5', 1, 2], ['C5', 3, 1], ['A4', 4, 1]),
          m(['D5', 1, 3], ['F5', 4, 1]),
          m(['C5', 1, 1.5], ['A4', 2.5, 0.5], ['A4', 3, 1], ['F4', 4, 1]),
          m(['G4', 1, 1.5], ['F4', 2.5, 0.5], ['G4', 3, 1], ['A4', 4, 1]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['D4', 1, 2], ['C4', 3, 2]),
          m(['F4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-new-years-eve',
    title: "What Are You Doing New Year's Eve?",
    aliases: ['Frank Loesser', 'Ella Fitzgerald', 'Nancy Wilson', 'New Year', 'New Years Eve', 'holiday'],
    artist: 'Frank Loesser',
    style: 'jazz_standard',
    defaultKey: 'F',
    defaultBpm: 74,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['new-year', 'new-years', 'holiday', 'jazz', 'ballad', 'fingerstyle'],
    sections: [
      {
        id: 'nye-a1',
        label: 'A1 Section (Maybe Its Much Too Early)',
        bars: 8,
        progression: '| Fmaj7 | F#dim7 | Gm7 | C7 | Fmaj7 D7 | Gm7 C7 | Fmaj7 Bb7 | Fmaj7 C7 |',
        melody: [
          m(['C4', 1, 1], ['F4', 2, 1], ['A4', 3, 2]),
          m(['A4', 1, 2], ['C5', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['Ab4', 1, 2], ['F4', 3, 2]),
          m(['F4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2])
        ]
      },
      {
        id: 'nye-b',
        label: 'Bridge (When The Bells Begin To Ring)',
        bars: 8,
        progression: '| Bbm7 | Eb7 | Abmaj7 | % | Gm7 | C7 | Gm7 | C7 |',
        melody: [
          m(['Db5', 1, 2], ['Bb4', 3, 2]),
          m(['G4', 1, 2], ['Eb4', 3, 2]),
          m(['Eb5', 1, 2], ['C5', 3, 2]),
          m(['Ab4', 1, 4]),
          m(['D5', 1, 2], ['Bb4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['C5', 1, 2], ['Bb4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2])
        ]
      },
      {
        id: 'nye-a2',
        label: 'Final A (What Are You Doing New Years Eve?)',
        bars: 8,
        progression: '| Fmaj7 | F#dim7 | Gm7 | C7 | Fmaj7 D7 | Gm7 C7 | Fmaj7 | % |',
        melody: [
          m(['C4', 1, 1], ['F4', 2, 1], ['A4', 3, 2]),
          m(['A4', 1, 2], ['C5', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['D4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 4]),
          m(['F4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-let-it-snow',
    title: 'Let It Snow! Let It Snow! Let It Snow!',
    aliases: ['Dean Martin', 'Frank Sinatra', 'Let It Snow', 'winter', 'xmas', 'holiday'],
    artist: 'Jule Styne & Sammy Cahn',
    style: 'jazz_standard',
    defaultKey: 'F',
    defaultBpm: 134,
    timeSignature: '4/4',
    form: 'AABA Swing Standard',
    tags: ['christmas', 'xmas', 'holiday', 'winter', 'jazz', 'swing', 'fingerstyle'],
    sections: [
      {
        id: 'lis-a',
        label: 'A Section (Oh The Weather Outside Is Frightful)',
        bars: 8,
        progression: '| F | C7 | F | % | Gm7 | C7 | F | C7 |',
        melody: [
          m(['C4', 1, 1], ['C4', 2, 1], ['C5', 3, 1], ['C5', 4, 1]),
          m(['Bb4', 1, 2], ['A4', 3, 1], ['G4', 4, 1]),
          m(['F4', 1, 4]),
          m(['C4', 1, 2], ['C4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2])
        ]
      },
      {
        id: 'lis-b',
        label: 'Bridge (When We Finally Kiss Goodnight)',
        bars: 8,
        progression: '| Cmaj7 | Dm7 G7 | Cmaj7 | Dm7 G7 | Cmaj7 | D7 | Gm7 | C7 |',
        melody: [
          m(['E4', 1, 1], ['G4', 2, 1], ['C5', 3, 2]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 4]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['E4', 1, 1], ['G4', 2, 1], ['C5', 3, 2]),
          m(['A4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2]),
          m(['E4', 1, 2], ['C4', 3, 2]),
          m(['F4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-o-holy-night',
    title: 'O Holy Night',
    aliases: ['Cantique de Noel', 'Adolphe Adam', 'Christmas hymn', 'xmas', 'holiday'],
    artist: 'Adolphe Adam',
    style: 'folk',
    defaultKey: 'C',
    defaultBpm: 68,
    timeSignature: '3/4',
    form: '16-Bar Classical Carol',
    tags: ['christmas', 'xmas', 'holiday', 'classical', 'waltz', 'fingerstyle'],
    sections: [
      {
        id: 'ohn-a',
        label: 'Verse (O Holy Night, The Stars Are Brightly Shining)',
        bars: 8,
        progression: '| C | % | F | C | G7 | C | Em | B7 Em |',
        melody: [
          m(['E4', 1, 1.5], ['E4', 2.5, 0.5], ['E4', 3, 1]),
          m(['G4', 1, 2], ['G4', 3, 1]),
          m(['A4', 1, 1.5], ['A4', 2.5, 0.5], ['F4', 3, 1]),
          m(['C5', 1, 2], ['G4', 3, 1]),
          m(['G4', 1, 1.5], ['F4', 2.5, 0.5], ['D4', 3, 1]),
          m(['E4', 1, 3]),
          m(['G4', 1, 1.5], ['G4', 2.5, 0.5], ['B4', 3, 1]),
          m(['A4', 1, 2], ['F#4', 3, 1]),
          m(['E4', 1, 3])
        ]
      },
      {
        id: 'ohn-b',
        label: 'Chorus (Fall On Your Knees)',
        bars: 8,
        progression: '| G7 | C | G7 | C | C | G7 | F G7 | C |',
        melody: [
          m(['B4', 1, 2], ['G4', 3, 1]),
          m(['C5', 1, 2], ['G4', 3, 1]),
          m(['D5', 1, 2], ['B4', 3, 1]),
          m(['C5', 1, 3]),
          m(['E5', 1, 2], ['C5', 3, 1]),
          m(['D5', 1, 2], ['B4', 3, 1]),
          m(['A4', 1, 2], ['B4', 3, 1]),
          m(['B4', 1, 2], ['D5', 3, 1]),
          m(['C5', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-all-i-want-christmas',
    title: 'All I Want For Christmas Is You',
    aliases: ['Mariah Carey', 'Pop Christmas', 'xmas', 'holiday'],
    artist: 'Mariah Carey & Walter Afanasieff',
    style: 'pop_rock',
    defaultKey: 'G',
    defaultBpm: 150,
    timeSignature: '4/4',
    form: '16-Bar Intro & Chorus',
    tags: ['christmas', 'xmas', 'holiday', 'pop', 'swing', 'fingerstyle'],
    sections: [
      {
        id: 'aiw-a',
        label: 'Intro Ballad (I Dont Want A Lot For Christmas)',
        bars: 8,
        progression: '| G | G/B | C | Cm | G/D | E7 Am7 | D7 | G |',
        melody: [
          m(['D4', 1, 1], ['G4', 2, 1], ['B4', 3, 1], ['A4', 4, 1]),
          m(['B4', 1, 2], ['D5', 3, 2]),
          m(['E5', 1, 2], ['D5', 3, 1], ['C5', 4, 1]),
          m(['Eb5', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['G#4', 1, 2], ['B4', 3, 2]),
          m(['C5', 1, 2], ['A4', 3, 2]),
          m(['A4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 4])
        ]
      },
      {
        id: 'aiw-b',
        label: 'Chorus (All I Want For Christmas Is You)',
        bars: 8,
        progression: '| G | % | C | Cm | G | E7 | Am7 D7 | G |',
        melody: [
          m(['D5', 1, 1], ['B4', 2, 1], ['G4', 3, 1], ['B4', 4, 1]),
          m(['D5', 1, 4]),
          m(['E5', 1, 2], ['D5', 3, 1], ['C5', 4, 1]),
          m(['Eb5', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['E5', 1, 2], ['D5', 3, 2]),
          m(['C5', 1, 2], ['B4', 3, 2]),
          m(['A4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-its-beginning-to-look',
    title: "It's Beginning To Look A Lot Like Christmas",
    aliases: ['Michael Buble', 'Perry Como', 'Meredith Willson', 'xmas', 'holiday'],
    artist: 'Meredith Willson',
    style: 'jazz_standard',
    defaultKey: 'F',
    defaultBpm: 104,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['christmas', 'xmas', 'holiday', 'jazz', 'swing', 'fingerstyle'],
    sections: [
      {
        id: 'ibl-a',
        label: 'A Section (Everywhere You Go)',
        bars: 8,
        progression: '| Fmaj7 | Bb7 | Fmaj7 | D7 | Gm7 | C7 | Fmaj7 | C7 |',
        melody: [
          m(['C4', 1, 1], ['D4', 2, 1], ['F4', 3, 1], ['A4', 4, 1]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['A4', 1, 2], ['F4', 3, 2]),
          m(['F#4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 1], ['A4', 2, 1], ['Bb4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['F4', 1, 4]),
          m(['C4', 1, 2], ['E4', 3, 2])
        ]
      },
      {
        id: 'ibl-b',
        label: 'Bridge (A Pair Of Hopalong Boots)',
        bars: 8,
        progression: '| Am7 | D7 | Gm7 | C7 | Am7 | D7 | Gm7 | C7 |',
        melody: [
          m(['E4', 1, 1], ['A4', 2, 1], ['C5', 3, 2]),
          m(['A4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 1], ['Bb4', 2, 1], ['D5', 3, 2]),
          m(['C5', 1, 2], ['Bb4', 3, 2]),
          m(['A4', 1, 2], ['E4', 3, 2]),
          m(['D4', 1, 2], ['F#4', 3, 2]),
          m(['G4', 1, 2], ['Bb4', 3, 2]),
          m(['G4', 1, 2], ['E4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-silver-bells',
    title: 'Silver Bells',
    aliases: ['Jay Livingston', 'Ray Evans', 'Christmas waltz', '3/4', 'xmas', 'holiday'],
    artist: 'Jay Livingston & Ray Evans',
    style: 'jazz_standard',
    defaultKey: 'G',
    defaultBpm: 94,
    timeSignature: '3/4',
    form: '16-Bar 3/4 Holiday Waltz',
    tags: ['christmas', 'xmas', 'holiday', 'waltz', 'jazz', 'fingerstyle'],
    sections: [
      {
        id: 'sb-a',
        label: 'Verse (City Sidewalks, Busy Sidewalks)',
        bars: 8,
        progression: '| G | Gmaj7 | G7 | C | Am7 | D7 | G | D7 |',
        melody: [
          m(['D4', 1, 1], ['E4', 2, 1], ['G4', 3, 1]),
          m(['F#4', 1, 2], ['G4', 3, 1]),
          m(['F4', 1, 2], ['G4', 3, 1]),
          m(['E4', 1, 3]),
          m(['C4', 1, 1], ['D4', 2, 1], ['E4', 3, 1]),
          m(['F#4', 1, 2], ['A4', 3, 1]),
          m(['G4', 1, 3]),
          m(['A4', 1, 2], ['F#4', 3, 1])
        ]
      },
      {
        id: 'sb-b',
        label: 'Chorus (Silver Bells, Its Christmas Time In The City)',
        bars: 8,
        progression: '| G | % | C | % | D7 | % | G | % |',
        melody: [
          m(['B4', 1, 2], ['A4', 3, 1]),
          m(['G4', 1, 3]),
          m(['C5', 1, 2], ['B4', 3, 1]),
          m(['A4', 1, 3]),
          m(['D5', 1, 1], ['C5', 2, 1], ['B4', 3, 1]),
          m(['A4', 1, 2], ['F#4', 3, 1]),
          m(['G4', 1, 3]),
          m(['G4', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-santa-claus-comin',
    title: "Santa Claus Is Comin' To Town",
    aliases: ['Santa Claus Is Coming To Town', 'J Fred Coots', 'xmas', 'holiday'],
    artist: 'J. Fred Coots & Haven Gillespie',
    style: 'jazz_standard',
    defaultKey: 'C',
    defaultBpm: 136,
    timeSignature: '4/4',
    form: 'AABA Swing Standard',
    tags: ['christmas', 'xmas', 'holiday', 'jazz', 'swing', 'fingerstyle'],
    sections: [
      {
        id: 'sci-a',
        label: 'A Section (You Better Watch Out)',
        bars: 8,
        progression: '| C6 | F | C6 | F | C6 | Am7 Dm7 | G7 | C6 |',
        melody: [
          m(['G4', 1, 1], ['E4', 2, 1], ['F4', 3, 1], ['G4', 4, 1]),
          m(['A4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 1], ['E4', 2, 1], ['F4', 3, 1], ['G4', 4, 1]),
          m(['A4', 1, 4]),
          m(['C5', 1, 1], ['B4', 2, 1], ['A4', 3, 1], ['G4', 4, 1]),
          m(['E4', 1, 2], ['F4', 3, 2]),
          m(['G4', 1, 2], ['D4', 3, 2]),
          m(['F4', 1, 2], ['D4', 3, 2]),
          m(['C4', 1, 4])
        ]
      },
      {
        id: 'sci-b',
        label: 'Bridge (He Sees You When Youre Sleeping)',
        bars: 8,
        progression: '| C7 | % | F | % | D7 | % | G7 | % |',
        melody: [
          m(['C5', 1, 1], ['D5', 2, 1], ['C5', 3, 1], ['Bb4', 4, 1]),
          m(['G4', 1, 4]),
          m(['A4', 1, 1], ['Bb4', 2, 1], ['A4', 3, 1], ['G4', 4, 1]),
          m(['F4', 1, 4]),
          m(['D5', 1, 1], ['E5', 2, 1], ['D5', 3, 1], ['C5', 4, 1]),
          m(['A4', 1, 4]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 2], ['F4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-greensleeves-christmas',
    title: 'What Child Is This (Greensleeves)',
    aliases: ['Greensleeves', 'What Child Is This', '3/4 Christmas', 'fingerstyle classical', 'xmas', 'holiday'],
    artist: 'Traditional English',
    style: 'folk',
    defaultKey: 'Am',
    defaultBpm: 76,
    timeSignature: '3/4',
    form: '16-Bar 3/4 Acoustic Fingerstyle',
    tags: ['christmas', 'xmas', 'holiday', 'classical', 'waltz', 'fingerstyle'],
    sections: [
      {
        id: 'gsx-a',
        label: 'Verse (What Child Is This)',
        bars: 8,
        progression: '| Am | G | F | E7 | Am | G | F E7 | Am |',
        melody: [
          m(['C5', 1, 2], ['D5', 3, 1]),
          m(['E5', 1, 1.5], ['F5', 2.5, 0.5], ['E5', 3, 1]),
          m(['D5', 1, 2], ['B4', 3, 1]),
          m(['G#4', 1, 1.5], ['A4', 2.5, 0.5], ['B4', 3, 1]),
          m(['C5', 1, 2], ['A4', 3, 1]),
          m(['G4', 1, 1.5], ['A4', 2.5, 0.5], ['B4', 3, 1]),
          m(['A4', 1, 2], ['G#4', 3, 1]),
          m(['F#4', 1, 2], ['G#4', 3, 1]),
          m(['A4', 1, 3])
        ]
      },
      {
        id: 'gsx-b',
        label: 'Chorus (This, This Is Christ The King)',
        bars: 8,
        progression: '| C | G | F | E7 | C | G | F E7 | Am |',
        melody: [
          m(['G5', 1, 2], ['F5', 3, 1]),
          m(['E5', 1, 1.5], ['D5', 2.5, 0.5], ['B4', 3, 1]),
          m(['G4', 1, 1.5], ['A4', 2.5, 0.5], ['B4', 3, 1]),
          m(['C5', 1, 2], ['A4', 3, 1]),
          m(['G5', 1, 2], ['F5', 3, 1]),
          m(['E5', 1, 1.5], ['D5', 2.5, 0.5], ['B4', 3, 1]),
          m(['A4', 1, 2], ['G#4', 3, 1]),
          m(['F#4', 1, 2], ['G#4', 3, 1]),
          m(['A4', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-sleigh-ride',
    title: 'Sleigh Ride',
    aliases: ['Leroy Anderson', 'The Ronettes', 'xmas', 'holiday'],
    artist: 'Leroy Anderson',
    style: 'jazz_standard',
    defaultKey: 'G',
    defaultBpm: 138,
    timeSignature: '4/4',
    form: 'AABA Swing Standard',
    tags: ['christmas', 'xmas', 'holiday', 'winter', 'jazz', 'swing', 'fingerstyle'],
    sections: [
      {
        id: 'sr-a',
        label: 'A Section (Just Hear Those Sleigh Bells Jingling)',
        bars: 8,
        progression: '| G | Em7 | Am7 | D7 | G | Em7 | Am7 D7 | G |',
        melody: [
          m(['D5', 1, 1], ['E5', 2, 1], ['D5', 3, 1], ['B4', 4, 1]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['A4', 1, 1], ['B4', 2, 1], ['A4', 3, 1], ['F#4', 4, 1]),
          m(['D4', 1, 4]),
          m(['D5', 1, 1], ['E5', 2, 1], ['D5', 3, 1], ['B4', 4, 1]),
          m(['G4', 1, 2], ['E4', 3, 2]),
          m(['A4', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 2], ['A4', 3, 2]),
          m(['G4', 1, 4])
        ]
      },
      {
        id: 'sr-b',
        label: 'Bridge (Giddy Yap, Giddy Yap, Lets Go)',
        bars: 8,
        progression: '| D | Am7 D7 | G | Em7 | A7 | % | D7 | % |',
        melody: [
          m(['A4', 1, 2], ['F#4', 3, 2]),
          m(['E4', 1, 2], ['G4', 3, 2]),
          m(['F#4', 1, 2], ['D4', 3, 2]),
          m(['B4', 1, 2], ['D5', 3, 2]),
          m(['B4', 1, 2], ['G4', 3, 2]),
          m(['C#5', 1, 2], ['A4', 3, 2]),
          m(['E5', 1, 4]),
          m(['D5', 1, 2], ['C5', 3, 2]),
          m(['A4', 1, 4])
        ]
      }
    ]
  },
  {
    id: 'song-rockin-around-christmas',
    title: "Rockin' Around The Christmas Tree",
    aliases: ['Rocking Around The Christmas Tree', 'Brenda Lee', 'xmas', 'holiday'],
    artist: 'Johnny Marks / Brenda Lee',
    style: 'pop_rock',
    defaultKey: 'Ab',
    defaultBpm: 140,
    timeSignature: '4/4',
    form: 'AABA Retro Rock/Swing',
    tags: ['christmas', 'xmas', 'holiday', 'rockabilly', 'swing', 'fingerstyle'],
    sections: [
      {
        id: 'ract-a',
        label: 'A Section (At The Christmas Party Hop)',
        bars: 8,
        progression: '| Ab | % | Eb7 | % | Eb7 | % | Ab | % |',
        melody: [
          m(['Eb4', 1, 1], ['Ab4', 2, 1], ['C5', 3, 2]),
          m(['Ab4', 1, 2], ['Eb4', 3, 2]),
          m(['G4', 1, 1], ['Bb4', 2, 1], ['Db5', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2]),
          m(['Eb4', 1, 1], ['G4', 2, 1], ['Bb4', 3, 2]),
          m(['Db5', 1, 2], ['Bb4', 3, 2]),
          m(['C5', 1, 2], ['Ab4', 3, 2]),
          m(['Eb4', 1, 4])
        ]
      },
      {
        id: 'ract-b',
        label: 'Bridge (You Will Get A Sentimental Feeling)',
        bars: 8,
        progression: '| Db | % | Ab | % | Bb7 | % | Eb7 | % |',
        melody: [
          m(['F4', 1, 1], ['Ab4', 2, 1], ['Db5', 3, 2]),
          m(['F5', 1, 2], ['Db5', 3, 2]),
          m(['Eb5', 1, 2], ['C5', 3, 2]),
          m(['Ab4', 1, 4]),
          m(['D5', 1, 2], ['Bb4', 3, 2]),
          m(['F4', 1, 2], ['Bb4', 3, 2]),
          m(['Eb5', 1, 2], ['Db5', 3, 2]),
          m(['Bb4', 1, 2], ['G4', 3, 2])
        ]
      }
    ]
  },
  {
    id: 'song-o-christmas-tree',
    title: 'O Christmas Tree (O Tannenbaum)',
    aliases: ['O Tannenbaum', 'Vince Guaraldi', 'Charlie Brown Christmas', '3/4', 'xmas', 'holiday'],
    artist: 'Traditional / Vince Guaraldi Feel',
    style: 'jazz_standard',
    defaultKey: 'F',
    defaultBpm: 86,
    timeSignature: '3/4',
    form: '16-Bar 3/4 Jazz Waltz',
    tags: ['christmas', 'xmas', 'holiday', 'jazz', 'waltz', 'fingerstyle'],
    sections: [
      {
        id: 'oct-a',
        label: 'A Section (O Tannenbaum)',
        bars: 8,
        progression: '| F | Gm7 C7 | F | Dm7 | Gm7 | C7 | F | C7 |',
        melody: [
          m(['C4', 1, 1], ['F4', 2, 1], ['F4', 3, 1]),
          m(['G4', 1, 2], ['G4', 3, 1]),
          m(['A4', 1, 2], ['A4', 3, 1]),
          m(['A4', 1, 3]),
          m(['A4', 1, 1], ['G4', 2, 1], ['A4', 3, 1]),
          m(['Bb4', 1, 3]),
          m(['E4', 1, 2], ['G4', 3, 1]),
          m(['F4', 1, 3]),
          m(['C4', 1, 3])
        ]
      },
      {
        id: 'oct-b',
        label: 'B Section (How Lovely Are Thy Branches)',
        bars: 8,
        progression: '| F7 | Bb | Gm7 | C7 | F | Gm7 C7 | F | % |',
        melody: [
          m(['C5', 1, 1], ['A4', 2, 1], ['D5', 3, 1]),
          m(['C5', 1, 1.5], ['Bb4', 2.5, 0.5], ['Bb4', 3, 1]),
          m(['Bb4', 1, 1], ['G4', 2, 1], ['C5', 3, 1]),
          m(['Bb4', 1, 1.5], ['A4', 2.5, 0.5], ['A4', 3, 1]),
          m(['C4', 1, 1], ['F4', 2, 1], ['F4', 3, 1]),
          m(['G4', 1, 2], ['A4', 3, 1]),
          m(['Bb4', 1, 2], ['E4', 3, 1]),
          m(['F4', 1, 3]),
          m(['F4', 1, 3])
        ]
      }
    ]
  },
  {
    id: 'song-los-peces-en-el-rio',
    title: 'Los Peces en el Río (Spanish Carol)',
    aliases: ['Spanish Christmas Carol', 'Villancico', 'Nochebuena', 'Spanish', 'xmas', 'holiday'],
    artist: 'Traditional Spanish',
    style: 'flamenco_spanish',
    defaultKey: 'Am',
    defaultBpm: 112,
    timeSignature: '4/4',
    form: '16-Bar Spanish Villancico',
    tags: ['christmas', 'xmas', 'holiday', 'spanish', 'flamenco', 'fingerstyle'],
    sections: [
      {
        id: 'pec-a',
        label: 'Verse (La Virgen Se Está Peinando)',
        bars: 8,
        progression: '| Am | % | E7 | % | Dm | E7 | Am | E7 |',
        melody: [
          m(['A4', 1, 1], ['B4', 2, 1], ['C5', 3, 1], ['D5', 4, 1]),
          m(['E5', 1, 2], ['C5', 3, 2]),
          m(['B4', 1, 1], ['C5', 2, 1], ['D5', 3, 1], ['B4', 4, 1]),
          m(['G#4', 1, 4]),
          m(['F4', 1, 1], ['G4', 2, 1], ['A4', 3, 1], ['B4', 4, 1]),
          m(['G#4', 1, 2], ['B4', 3, 2]),
          m(['A4', 1, 4]),
          m(['E4', 1, 2], ['G#4', 3, 2])
        ]
      },
      {
        id: 'pec-b',
        label: 'Chorus (Pero Mira Cómo Beben)',
        bars: 8,
        progression: '| Am | E7 | Am | % | Dm | E7 | Am | % |',
        melody: [
          m(['C5', 1, 1], ['C5', 2, 1], ['B4', 3, 1], ['A4', 4, 1]),
          m(['G#4', 1, 2], ['B4', 3, 2]),
          m(['A4', 1, 2], ['E4', 3, 2]),
          m(['C5', 1, 4]),
          m(['D5', 1, 1], ['D5', 2, 1], ['C5', 3, 1], ['B4', 4, 1]),
          m(['G#4', 1, 2], ['E4', 3, 2]),
          m(['A4', 1, 4]),
          m(['A4', 1, 4])
        ]
      }
    ]
  }
];
