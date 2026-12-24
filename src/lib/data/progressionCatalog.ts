export type ProgressionCategory =
  | 'Jazz'
  | 'Barry Harris'
  | 'Blues'
  | 'Modal'
  | 'Latin / Flamenco'
  | 'Soul / Pop';

export interface ProgressionTemplate {
  id: string;
  title: string;
  roman: string;
  aliases: string[];
  category: ProgressionCategory;
  defaultKey: string;
  isMinor: boolean;
  defaultBpm: number;
  description: string;
  progression: string;
  tags: string[];
}

export const OFFLINE_PROGRESSION_CATALOG: ProgressionTemplate[] = [
  {
    id: 'prog-minor-251',
    title: 'Minor ii–V–i (iiø7–V7b9–i)',
    roman: 'iiø7 → V7b9 → i6 → i7',
    aliases: [
      'minor 251',
      'minor 2-5-1',
      'minor ii-v-i',
      'minor ii v i',
      '251 minor',
      '2-5-1 minor',
      'half diminished',
      'm7b5',
      'iiø7'
    ],
    category: 'Jazz',
    defaultKey: 'Am',
    isMinor: true,
    defaultBpm: 120,
    description: 'Essential minor jazz cadence resolving half-diminished iiø7 through altered V7b9 to tonic minor.',
    progression: '| Bm7b5 | E7b9 | Am6 | Am7 |',
    tags: ['jazz', 'minor', 'ii-V-i', 'minor-251']
  },
  {
    id: 'prog-minor-251-turnaround',
    title: 'Minor i–iiø7–V7b9–i Loop',
    roman: 'i7 → iiø7 → V7b9 → i7',
    aliases: [
      'minor 251 loop',
      'minor 2-5-1 loop',
      '1 2 5 1 minor',
      'minor ii-v-i vamp',
      'blue bossa cadence'
    ],
    category: 'Jazz',
    defaultKey: 'Cm',
    isMinor: true,
    defaultBpm: 126,
    description: '4-bar minor practice loop starting on the tonic minor chord and cycling back through iiø7–V7b9.',
    progression: '| Cm7 | Dm7b5 | G7b9 | Cm7 |',
    tags: ['jazz', 'minor', 'ii-V-i', 'practice']
  },
  {
    id: 'prog-major-251',
    title: 'Major ii–V–I Cadence',
    roman: 'ii7 → V7 → IΔ7',
    aliases: [
      'major 251',
      '251',
      '2-5-1',
      'ii-v-i',
      'ii v i',
      'major ii-v-i',
      'two five one'
    ],
    category: 'Jazz',
    defaultKey: 'Bb',
    isMinor: false,
    defaultBpm: 120,
    description: 'The foundational jazz cadence resolving through the cycle of fifths.',
    progression: '| Cm7 | F7 | Bbmaj7 | % |',
    tags: ['jazz', 'ii-V-I', 'cadence']
  },
  {
    id: 'prog-major-2514',
    title: 'Major ii–V–I–IV',
    roman: 'ii7 → V7 → IΔ7 → IVΔ7',
    aliases: ['2514', '2-5-1-4', '251 4', 'autumn leaves A', 'major 251'],
    category: 'Jazz',
    defaultKey: 'Bb',
    isMinor: false,
    defaultBpm: 118,
    description: 'Classic 4-bar jazz cadence moving from IΔ7 up to IVΔ7.',
    progression: '| Cm7 | F7 | Bbmaj7 | Ebmaj7 |',
    tags: ['jazz', 'ii-V-I']
  },
  {
    id: 'prog-jazz-turnaround-1625',
    title: 'Standard Jazz Turnaround (I–VI7–ii–V)',
    roman: 'IΔ7 → VI7 → ii7 → V7',
    aliases: [
      'turnaround',
      '1625',
      '1-6-2-5',
      'i vi ii v',
      'dominant turnaround',
      'rhythm turnaround'
    ],
    category: 'Jazz',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 132,
    description: 'Classic 1–6–2–5 turnaround with secondary dominant VI7 leading into ii7.',
    progression: '| Cmaj7 | A7 | Dm7 | G7 |',
    tags: ['jazz', 'turnaround', 'bebop']
  },
  {
    id: 'prog-diatonic-1625',
    title: 'Diatonic Turnaround (I–vi–ii–V)',
    roman: 'IΔ7 → vi7 → ii7 → V7',
    aliases: ['1625 diatonic', '1-6-2-5', 'i vi ii v', 'turnaround'],
    category: 'Jazz',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 116,
    description: 'Smooth diatonic 4-bar turnaround common across standards and ballads.',
    progression: '| Cmaj7 | Am7 | Dm7 | G7 |',
    tags: ['jazz', 'turnaround']
  },
  {
    id: 'prog-minor-turnaround',
    title: 'Minor Turnaround (i–VI–iiø7–V7b9)',
    roman: 'i7 → VIΔ7 → iiø7 → V7b9',
    aliases: ['minor turnaround', 'minor 1625', 'minor 1-6-2-5', '1 6 2 5 minor'],
    category: 'Jazz',
    defaultKey: 'Am',
    isMinor: true,
    defaultBpm: 116,
    description: 'Minor-key 1–6–2–5 turnaround cycling through the natural VIΔ7 chord.',
    progression: '| Am7 | Fmaj7 | Bm7b5 | E7b9 |',
    tags: ['jazz', 'minor', 'turnaround']
  },
  {
    id: 'prog-tritone-sub-251',
    title: 'Tritone Sub ii–V–I (ii7–bII7–IΔ7)',
    roman: 'ii7 → bII7 → IΔ7',
    aliases: [
      'tritone sub',
      'tritone substitution',
      'sub v',
      'bII7',
      'chromatic 251',
      '251 tritone'
    ],
    category: 'Jazz',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 124,
    description: 'Substitutes bII7 for V7 to create smooth chromatic half-step bass motion into IΔ7.',
    progression: '| Dm7 | Db7 | Cmaj7 | % |',
    tags: ['jazz', 'tritone-sub', 'ii-V-I']
  },
  {
    id: 'prog-backdoor-251',
    title: 'Backdoor ii–V (iv7–bVII7–IΔ7)',
    roman: 'iv7 → bVII7 → IΔ7',
    aliases: ['backdoor', 'backdoor 25', 'backdoor dominant', 'iv bvii i', 'iv7 bvii7'],
    category: 'Jazz',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 118,
    description: 'Approach tonic IΔ7 from a whole step below via modal interchange iv7 and bVII7.',
    progression: '| Fm7 | Bb7 | Cmaj7 | % |',
    tags: ['jazz', 'backdoor', 'modal-interchange']
  },
  {
    id: 'prog-bird-3625',
    title: '3–6–2–5 Turnaround (iii7–VI7–ii7–V7)',
    roman: 'iii7 → VI7 → ii7 → V7',
    aliases: ['3625', '3-6-2-5', 'iii vi ii v', 'bird turnaround'],
    category: 'Jazz',
    defaultKey: 'Bb',
    isMinor: false,
    defaultBpm: 140,
    description: 'Bebop chain of fifths moving smoothly from iii7 through VI7–ii7–V7.',
    progression: '| Dm7 | G7 | Cm7 | F7 |',
    tags: ['jazz', 'bebop', 'turnaround']
  },
  {
    id: 'prog-tadd-dameron',
    title: 'Tadd Dameron Turnaround (Lady Bird)',
    roman: 'IΔ7 → bIII7 → bVIΔ7 → bII7',
    aliases: ['tadd dameron', 'lady bird', 'dameron turnaround', 'coltrane turnaround'],
    category: 'Jazz',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 136,
    description: 'Chromatic bebop turnaround stepping through major-third and tritone cycles.',
    progression: '| Cmaj7 | Eb7 | Abmaj7 | Db7 |',
    tags: ['jazz', 'bebop', 'turnaround']
  },
  {
    id: 'prog-coltrane-countdown',
    title: 'Coltrane Countdown (ii–V Substitution)',
    roman: 'ii7 → bVI7 → bIIΔ7 → V7 → IΔ7',
    aliases: ['coltrane', 'countdown', 'coltrane changes', 'giant steps 251', '251 coltrane'],
    category: 'Jazz',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 168,
    description: 'Symmetric major-third harmonic cycle superimposed over a standard ii–V–I.',
    progression: '| Dm7 Ab7 | Dbmaj7 E7 | Amaj7 C7 | Fmaj7 G7 | Cmaj7 |',
    tags: ['jazz', 'coltrane', 'bebop']
  },
  {
    id: 'prog-barry-harris-major',
    title: 'Barry Harris Major 6th-Diminished Cycle',
    roman: 'I6 → vii°7 → I6 → ii°7',
    aliases: ['barry harris', '6th diminished', 'sixth diminished', 'bh6dim'],
    category: 'Barry Harris',
    defaultKey: 'Bb',
    isMinor: false,
    defaultBpm: 112,
    description: 'Alternating tonic major-6th and passing diminished-7th chords up the Barry Harris 8-note scale.',
    progression: '| Bb6 | Adim7 | Bb6 | Cdim7 | Bb6 | Edim7 | Bb6 | F7 |',
    tags: ['barry-harris', 'jazz', 'chord-melody']
  },
  {
    id: 'prog-barry-harris-minor',
    title: 'Barry Harris Minor 6th-Diminished Cycle',
    roman: 'i6 → vii°7 → i6 → ii°7',
    aliases: ['barry harris minor', 'minor 6th diminished', 'bhm6dim', 'minor sixth diminished'],
    category: 'Barry Harris',
    defaultKey: 'Gm',
    isMinor: true,
    defaultBpm: 112,
    description: 'Alternating minor-6th tonic voicings with passing diminished chords for minor chord-melody.',
    progression: '| Gm6 | F#dim7 | Gm6 | Adim7 | Gm6 | C#dim7 | Gm6 | D7b9 |',
    tags: ['barry-harris', 'minor', 'chord-melody']
  },
  {
    id: 'prog-minor-line-cliche',
    title: 'Minor Line Cliché (Chromatic Descent)',
    roman: 'i → i(maj7) → i7 → i6',
    aliases: ['line cliche', 'chromatic descent', 'my funny valentine', 'stairway', 'james bond'],
    category: 'Jazz',
    defaultKey: 'Am',
    isMinor: true,
    defaultBpm: 92,
    description: 'Inner-voice chromatic descent (1 → 7 → b7 → 6) over a static minor root.',
    progression: '| Am | Ammaj7 | Am7 | Am6 |',
    tags: ['minor', 'ballad', 'voice-leading']
  },
  {
    id: 'prog-12bar-blues',
    title: '12-Bar Standard Blues',
    roman: 'I7 → IV7 → V7',
    aliases: ['12 bar blues', 'blues', 'standard blues', 'shuffle blues', '1 4 5 blues'],
    category: 'Blues',
    defaultKey: 'A',
    isMinor: false,
    defaultBpm: 100,
    description: 'Traditional 12-bar dominant blues form with quick-turnaround V7.',
    progression: '| A7 | D7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7 |',
    tags: ['blues', 'shuffle']
  },
  {
    id: 'prog-12bar-jazz-blues',
    title: '12-Bar Jazz / Bebop Blues',
    roman: 'I7 → IV7 → #iv°7 → iii7–VI7 → ii7–V7',
    aliases: ['jazz blues', 'bebop blues', 'bird blues', '12 bar jazz blues'],
    category: 'Blues',
    defaultKey: 'F',
    isMinor: false,
    defaultBpm: 136,
    description: '12-bar blues enriched with passing diminished chord, iii–VI7, and ii–V7 turnaround.',
    progression: '| F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | Am7 D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |',
    tags: ['jazz', 'blues', 'ii-V-I']
  },
  {
    id: 'prog-12bar-minor-blues',
    title: '12-Bar Minor Blues',
    roman: 'i7 → iv7 → bVI7 → V7b9',
    aliases: ['minor blues', '12 bar minor blues', 'thrill is gone', 'mr pc'],
    category: 'Blues',
    defaultKey: 'Bm',
    isMinor: true,
    defaultBpm: 94,
    description: 'Soulful 12-bar minor blues culminating in the signature bVI7 → V7 cadence.',
    progression: '| Bm7 | % | % | % | Em7 | % | Bm7 | % | G7 | F#7 | Bm7 | F#7 |',
    tags: ['blues', 'minor', 'lucille']
  },
  {
    id: 'prog-rhythm-changes-a',
    title: 'Rhythm Changes A-Section',
    roman: 'I–VI7 → ii–V → iii–VI7 → ii–V',
    aliases: ['rhythm changes', 'anatole', 'i got rhythm', 'oleo'],
    category: 'Jazz',
    defaultKey: 'Bb',
    isMinor: false,
    defaultBpm: 176,
    description: 'Up-tempo 8-bar A-section built on turnarounds and the IV–#iv°7 bridge approach.',
    progression: '| Bbmaj7 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 | Fm7 Bb7 | Ebmaj7 Edim7 | Cm7 F7 | Bbmaj7 |',
    tags: ['jazz', 'bebop', 'turnaround']
  },
  {
    id: 'prog-andalusian',
    title: 'Andalusian Cadence',
    roman: 'i → bVII → bVI → V7',
    aliases: ['andalusian', 'flamenco', 'spanish cadence', 'phrygian', 'hit the road jack'],
    category: 'Latin / Flamenco',
    defaultKey: 'Am',
    isMinor: true,
    defaultBpm: 112,
    description: 'Iconic descending Spanish/flamenco tetrachord resolving onto Phrygian-dominant V7.',
    progression: '| Am | G | F | E7 |',
    tags: ['flamenco', 'minor', 'spanish']
  },
  {
    id: 'prog-bossa-ipanema-turnaround',
    title: 'Bossa Nova Major Turnaround (IΔ7–II7–ii7–bII7)',
    roman: 'IΔ7 → II7 → ii7 → bII7',
    aliases: ['bossa', 'bossa nova', 'brazilian', 'ipanema', 'jobim', 'tritone bossa'],
    category: 'Latin / Flamenco',
    defaultKey: 'F',
    isMinor: false,
    defaultBpm: 124,
    description: 'Signature Rio bossa nova movement pairing tonic IΔ7 with Lydian-dominant II7 and chromatic bII7.',
    progression: '| Fmaj7 | G7 | Gm7 | Gb7 |',
    tags: ['bossa', 'brazilian', 'latin', 'jazz']
  },
  {
    id: 'prog-brazilian-descending-bass',
    title: 'Brazilian MPB Descending Bass (IΔ7–I/VII–vi7–IVΔ7)',
    roman: 'IΔ7 → V/7 → vi7 → IVΔ7',
    aliases: ['brazilian', 'mpb', 'bossa', 'aguas de marco', 'descending bass', 'samba'],
    category: 'Latin / Flamenco',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 116,
    description: 'Smooth stepwise bassline descent common in Brazilian MPB and fingerstyle bossa nova.',
    progression: '| Cmaj7 | G/B | Am7 | Fmaj7 |',
    tags: ['brazilian', 'bossa', 'samba', 'latin']
  },
  {
    id: 'prog-samba-choro-minor',
    title: 'Samba / Choro Minor Cadence (i7–iv7–iiø7–V7b9)',
    roman: 'i7 → iv7 → iiø7 → V7b9',
    aliases: ['samba', 'choro', 'brazilian minor', 'bossa minor', 'black orpheus', 'mas que nada'],
    category: 'Latin / Flamenco',
    defaultKey: 'Am',
    isMinor: true,
    defaultBpm: 118,
    description: 'Classic Brazilian minor choro and samba harmonic cycle with Phrygian-tinged V7b9.',
    progression: '| Am7 | Dm7 | Bm7b5 | E7b9 |',
    tags: ['brazilian', 'samba', 'bossa', 'minor', 'latin']
  },
  {
    id: 'prog-rumba-flamenca',
    title: 'Rumba Flamenca Groove (i7–IV7–bVI7–V7)',
    roman: 'i7 → IV7 → bVI7 → V7',
    aliases: ['rumba', 'rumba flamenca', 'spanish', 'flamenco', 'entre dos aguas', 'paco'],
    category: 'Latin / Flamenco',
    defaultKey: 'Em',
    isMinor: true,
    defaultBpm: 120,
    description: 'Driving Spanish rumba flamenca vamp mixing Dorian IV7 with fiery Phrygian V7.',
    progression: '| Em7 | A7 | C7 | B7 |',
    tags: ['flamenco', 'spanish', 'rumba', 'latin']
  },
  {
    id: 'prog-spanish-phrygian',
    title: 'Spanish Phrygian Compás (iv–bIII–bII–I)',
    roman: 'iv → bIII → bII → I',
    aliases: ['spanish', 'phrygian', 'solea', 'bulerias', 'malaguena', 'flamenco'],
    category: 'Latin / Flamenco',
    defaultKey: 'E',
    isMinor: false,
    defaultBpm: 108,
    description: 'Authentic flamenco por arriba (E Phrygian) resolution ending cleanly on major I.',
    progression: '| Dm | C | Bb | E |',
    tags: ['flamenco', 'spanish', 'phrygian']
  },
  {
    id: 'prog-latin-bolero',
    title: 'Spanish Bolero Cadence (i–i(maj7)–iv7–V7b9)',
    roman: 'i → i(maj7) → iv7 → V7b9',
    aliases: ['bolero', 'spanish', 'latin', 'besame mucho', 'romantico'],
    category: 'Latin / Flamenco',
    defaultKey: 'Dm',
    isMinor: true,
    defaultBpm: 92,
    description: 'Expressive Spanish/Latin bolero minor progression with chromatic inner-voice motion.',
    progression: '| Dm | Dmmaj7 | Gm7 | A7b9 |',
    tags: ['spanish', 'bolero', 'latin', 'minor']
  },
  {
    id: 'prog-dorian-vamp',
    title: 'Dorian Modal Vamp (i7–IV7)',
    roman: 'i7 → IV7',
    aliases: ['dorian', 'dorian vamp', 'modal vamp', 'oye como va', 'santana', 'so what'],
    category: 'Modal',
    defaultKey: 'Am',
    isMinor: true,
    defaultBpm: 118,
    description: 'Two-chord Dorian groove pairing minor 7th tonic with bright major-6th IV7.',
    progression: '| Am7 | D7 | Am7 | D7 |',
    tags: ['modal', 'dorian', 'latin']
  },
  {
    id: 'prog-neo-soul',
    title: 'Neo-Soul / R&B Descending 9ths',
    roman: 'IVΔ9 → iii7 → ii9 → IΔ9',
    aliases: ['neo soul', 'rnb', 'r&b', 'soul', 'maj9', '4 3 2 1'],
    category: 'Soul / Pop',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 86,
    description: 'Lush extended-chord descent common in modern neo-soul and R&B guitar.',
    progression: '| Fmaj9 | Em7 | Dm9 | Cmaj9 |',
    tags: ['neo-soul', 'rnb', 'extended']
  },
  {
    id: 'prog-gospel-minor-plagal',
    title: 'Minor Plagal / Gospel Cadence',
    roman: 'IΔ7 → IVΔ7 → ivm6 → IΔ7',
    aliases: ['minor plagal', 'gospel', 'iv minor', 'borrowed iv', 'amen cadence'],
    category: 'Soul / Pop',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 84,
    description: 'Warm plagal resolution borrowing the minor iv6 chord from parallel minor.',
    progression: '| Cmaj7 | Fmaj7 | Fm6 | Cmaj7 |',
    tags: ['gospel', 'ballad', 'modal-interchange']
  },
  {
    id: 'prog-pop-axis',
    title: 'Pop Axis Progression (I–V–vi–IV)',
    roman: 'I → V → vi → IV',
    aliases: ['axis', 'pop', '1564', '1-5-6-4', '1 5 6 4'],
    category: 'Soul / Pop',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 108,
    description: 'Four-chord pop/rock anthem progression.',
    progression: '| C | G | Am | F |',
    tags: ['pop', 'rock', 'beginner']
  },
  {
    id: 'prog-50s-doowop',
    title: '50s Doo-Wop (I–vi–IV–V)',
    roman: 'I → vi → IV → V',
    aliases: ['doowop', 'doo wop', '50s', '1645', '1-6-4-5', 'stand by me'],
    category: 'Soul / Pop',
    defaultKey: 'G',
    isMinor: false,
    defaultBpm: 96,
    description: 'Classic 1950s ballad and soul progression.',
    progression: '| G | Em | C | D |',
    tags: ['pop', 'soul', 'beginner']
  },
  {
    id: 'prog-holiday-jazz-ballad',
    title: 'Holiday Jazz Ballad (IΔ7–vi7–ii7–V7–IΔ7–IV7)',
    roman: 'IΔ7 → vi7 → ii7 → V7 → iii7 → VI7',
    aliases: ['christmas', 'xmas', 'holiday', 'merry little christmas', 'chestnuts'],
    category: 'Jazz',
    defaultKey: 'C',
    isMinor: false,
    defaultBpm: 72,
    description: 'Lush holiday jazz chord-melody progression with warm secondary dominants.',
    progression: '| Cmaj7 Am7 | Dm7 G7 | Em7 A7 | Dm7 G7 |',
    tags: ['christmas', 'holiday', 'jazz', 'ballad']
  },
  {
    id: 'prog-new-years-anthem',
    title: "New Year's Eve Turnaround (I–V7–vi–IV)",
    roman: 'I → V7 → vi → IV → I → V7',
    aliases: ['new year', 'new years', 'auld lang syne', 'holiday'],
    category: 'Soul / Pop',
    defaultKey: 'F',
    isMinor: false,
    defaultBpm: 84,
    description: 'Warm seasonal cadence inspired by Auld Lang Syne and classic year-end singalongs.',
    progression: '| F | C7 | Dm | Bb | F | C7 | Bb C7 | F |',
    tags: ['new-year', 'holiday', 'folk', 'ballad']
  }
];
