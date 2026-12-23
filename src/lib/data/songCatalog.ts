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
    tags: ['jazz', 'ii-V-I', 'minor', 'minor-251'],
    sections: [
      { id: 'al-a', label: 'A Section', bars: 8, progression: '| Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7b9 | Gm6 | Gm7 |' },
      { id: 'al-b', label: 'B Section', bars: 8, progression: '| Am7b5 | D7b9 | Gm7 | Gm7 | Cm7 | F7 | Bbmaj7 | Ebmaj7 |' },
      { id: 'al-c', label: 'C Section', bars: 8, progression: '| Am7b5 | D7b9 | Gm7 F7 | Em7b5 Eb7 | Am7b5 | D7b9 | Gm6 | % |' }
    ]
  },
  {
    id: 'song-blue-bossa',
    title: 'Blue Bossa',
    aliases: ['minor 251', 'ii-V-i bossa'],
    artist: 'Kenny Dorham',
    style: 'bossa_nova',
    defaultKey: 'Cm',
    defaultBpm: 132,
    timeSignature: '4/4',
    form: '16-Bar Bossa',
    tags: ['bossa', 'jazz', 'minor', 'minor-251'],
    sections: [
      { id: 'bb-a', label: 'A Section', bars: 8, progression: '| Cm7 | % | Fm7 | % | Dm7b5 | G7b9 | Cm7 | % |' },
      { id: 'bb-b', label: 'B Section (Modulation to Db)', bars: 8, progression: '| Ebm7 | Ab7 | Dbmaj7 | % | Dm7b5 | G7b9 | Cm7 | Dm7b5 G7b9 |' }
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
    id: 'song-fly-me-moon',
    title: 'Fly Me To The Moon',
    aliases: ['In Other Words', 'minor 251'],
    artist: 'Bart Howard',
    style: 'jazz_standard',
    defaultKey: 'C',
    defaultBpm: 118,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['jazz', 'circle-of-fifths', 'minor-251'],
    sections: [
      { id: 'fm-a', label: 'A Section', bars: 8, progression: '| Am7 | Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am7 A7 |' },
      { id: 'fm-b', label: 'B Section', bars: 8, progression: '| Dm7 | G7 | Cmaj7 | Em7 A7 | Dm7 | G7 | Cmaj7 | Bm7b5 E7 |' }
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
    tags: ['jazz', 'ballad', 'minor', 'minor-251'],
    sections: [
      { id: 'sum-a', label: 'A Section', bars: 8, progression: '| Am6 | E7b9 | Am6 | E7b9 | Am7 | A7 | Dm7 | F7 |' },
      { id: 'sum-b', label: 'B Section', bars: 8, progression: '| E7 | % | Am7 | D7 | Cmaj7 Am7 | Bm7b5 E7b9 | Am6 | Bm7b5 E7b9 |' }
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
    id: 'song-misty',
    title: 'Misty',
    artist: 'Erroll Garner',
    style: 'jazz_standard',
    defaultKey: 'Eb',
    defaultBpm: 72,
    timeSignature: '4/4',
    form: 'AABA (32 bars)',
    tags: ['jazz', 'ballad', 'chord-melody'],
    sections: [
      { id: 'my-a', label: 'A Section', bars: 8, progression: '| Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Ebmaj7 Cm7 | Fm7 Bb7 | Gm7 C7 | Fm7 Bb7 |' },
      { id: 'my-b', label: 'Bridge', bars: 8, progression: '| Bbm7 | Eb7 | Abmaj7 | % | Am7 | D7 | Fm7 | Bb7 |' }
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
    id: 'song-girl-ipanema',
    title: 'Bossa Nova in F (Ipanema Form)',
    aliases: ['Girl From Ipanema'],
    artist: 'Antonio Carlos Jobim Style',
    style: 'bossa_nova',
    defaultKey: 'F',
    defaultBpm: 126,
    timeSignature: '4/4',
    form: 'AABA',
    tags: ['bossa', 'lydian-dominant'],
    sections: [
      { id: 'gi-a', label: 'A Section', bars: 8, progression: '| Fmaj7 | % | G7 | % | Gm7 | Gb7 | Fmaj7 | Gb7 |' },
      { id: 'gi-b', label: 'Bridge', bars: 8, progression: '| Gbmaj7 | % | B7 | % | F#m7 | % | D7 | % |' }
    ]
  },
  {
    id: 'song-black-orpheus',
    title: 'Black Orpheus (Manhã de Carnaval)',
    aliases: ['Manha de Carnaval', 'minor 251'],
    artist: 'Luiz Bonfá',
    style: 'bossa_nova',
    defaultKey: 'Am',
    defaultBpm: 112,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['bossa', 'minor', 'minor-251'],
    sections: [
      { id: 'bo-a', label: 'A Section', bars: 8, progression: '| Am7 | Bm7b5 E7b9 | Am7 | Bm7b5 E7b9 | Am7 Dm7 | G7 Cmaj7 | Fmaj7 | Bm7b5 E7b9 |' },
      { id: 'bo-b', label: 'B Section', bars: 8, progression: '| Am7 | Bm7b5 E7b9 | Am7 | Em7b5 A7b9 | Dm7 | G7 | Cmaj7 | Bm7b5 E7b9 |' }
    ]
  },
  {
    id: 'song-corcovado',
    title: 'Corcovado (Quiet Nights)',
    aliases: ['Quiet Nights of Quiet Stars'],
    artist: 'Antonio Carlos Jobim',
    style: 'bossa_nova',
    defaultKey: 'C',
    defaultBpm: 114,
    timeSignature: '4/4',
    form: 'ABAC (32 bars)',
    tags: ['bossa', 'jazz', 'ii-V-I'],
    sections: [
      { id: 'cor-a', label: 'A Section', bars: 8, progression: '| Am6 | % | Abdim7 | % | Gm7 | C7 | Fmaj7 | % |' },
      { id: 'cor-b', label: 'B Section', bars: 8, progression: '| Fm7 | Bb7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | Bm7b5 E7b9 |' }
    ]
  },
  {
    id: 'song-wave',
    title: 'Wave',
    artist: 'Antonio Carlos Jobim',
    style: 'bossa_nova',
    defaultKey: 'D',
    defaultBpm: 122,
    timeSignature: '4/4',
    form: 'AABA (44 bars)',
    tags: ['bossa', 'jazz', 'chromatic'],
    sections: [
      { id: 'wv-a', label: 'A Section', bars: 12, progression: '| Dmaj7 | Bbdim7 | Am7 | D7 | Gmaj7 | Gm6 | F#7 | B7 | E7 | A7 | Dmaj7 | Em7 A7 |' },
      { id: 'wv-b', label: 'Bridge', bars: 8, progression: '| Dm7 | G7 | Cmaj7 | % | Cm7 | F7 | Bbmaj7 | Em7 A7 |' }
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
    id: 'song-andalusian',
    title: 'Andalusian Cadence (Flamenco)',
    artist: 'Spanish Traditional',
    style: 'flamenco_spanish',
    defaultKey: 'Am',
    defaultBpm: 112,
    timeSignature: '4/4',
    form: '4-Bar Loop',
    tags: ['flamenco', 'spanish', 'phrygian-dominant'],
    sections: [
      { id: 'an-a', label: 'Andalusian Loop', bars: 4, progression: '| Am | G | F | E7 |' },
      { id: 'an-b', label: 'Phrygian Tension', bars: 4, progression: '| E | F | G | F |' }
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
  }
];
