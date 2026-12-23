# Lucille — Complete Product Requirement Document (PRD) & Technical Requirement Document (TRD)

**Product Name:** Lucille (Working Title) **Type:** Offline-First, Local Guitar Chord Chart & Voicing Builder Web/Desktop App **Target Architecture:** Svelte 5 \+ Vite \+ TypeScript \+ Tauri v2 (Rust) / Optional WebAssembly **Theory Module:** `@lucille/theory-engine` (powered by `tonal` / `tonal.js`) **Date:** December 23, 2026  
\---

# PART 1: Product Requirement Document (PRD)

## 1.1 Product Vision & Objectives

Lucille is a zero-latency, offline-first guitar chord chart and voicing builder for songwriters, jazz players, session guitarists, and educators. It runs entirely locally with no cloud dependency, enabling users to paste raw lyric/chord transcripts, automatically parse and clean chord progressions, switch between rich jazz/extended voicings, transpose dynamically across alternate tunings, analyze scales and Barry Harris harmony systems directly alongside chords, audition chords and scales via built-in audio synthesis, and export crisp, print-ready charts without top-fret clipping.

## 1.2 Target Users & Core Jobs-to-be-Done

* **Jazz & Advanced Players:** Quickly compare alternate voicings (shell, drop-2, rootless, altered dominants), optimize voice leading across chord changes, and visualize Barry Harris 6th-diminished harmony and melodic minor modes.  
* **Songwriters & Gigging Musicians:** Paste messy chord sheets or spoken transcripts, clean them locally (optionally via a local Ollama instance), transpose for E-flat or Drop D tunings, and print reliable gig charts.  
* **Guitar Educators:** Build clean 3-column+ lesson sheets with custom chord diagrams, export to PNG/PDF, and share editable JSON project files.

## 1.3 Functional Requirements (FR)1.3 Functional Requirements (FR)

### FR-13: Modular Multi-View Arrangement Presentation & View Switcher

* ## **Multiple Dedicated Views & Combined 3-in-1 Mode:** Lucille supports seamless switching between dedicated single views—interactive chord charts, standard musical staff notation with labeled pitch names (e.g., C4, E4, G4), and multi-string tablature (TAB) lines—as well as a combined **3-in-1 View** displaying all three synchronized panels simultaneously.

* ## **Synchronized Cursor & Playback:** Navigating through chord cards, selecting barlines, or triggering playback updates the active playhead simultaneously across all active panels with sub-millisecond precision.

* ## **Live Interactive Chord Charts:** Chord cards in the multi-view arrangement include live interactive voicing switchers, audio playback triggers, scale overlay color-coding, and inline drag-and-drop reordering.

* ## **Customizable Layout Splitter:** Configurable side-by-side or top-and-bottom split panels with persistent user layout preferences saved locally in `localStorage` and structured JSON exports.1.3 Functional Requirements (FR)

### FR-13: Modular Multi-View Arrangement Presentation

* ## **Simultaneous Multi-View Rendering:** Lucille supports flexible, modular split-screen and stacked presentation layouts where users can view and edit chord charts, traditional standard musical staff notation, and multi-string tablature (TAB) simultaneously in a synchronized real-time view.

* ## **Synchronized Cursor & Playback:** Navigating through chord cards, selecting barlines, or triggering playback updates the active playhead simultaneously across the chord grid, staff notation score, and TAB renderer with sub-millisecond precision.

* ## **Live Interactive Chord Charts:** Chord cards in the multi-view arrangement include live interactive voicing switchers, audio playback triggers, scale overlay color-coding, and inline drag-and-drop reordering.

* ## **Customizable Layout Splitter:** Configurable side-by-side or top-and-bottom split panels with persistent user layout preferences saved locally in `localStorage` and structured JSON exports.

### FR-1: Global Chord Search Bar

* Instant fuzzy search by root note, chord quality, slash bass, or enharmonic alias (e.g., `Cmaj7#11`, `G13b9`, `D/F#`, `Bb7alt`).  
* Keyboard-first UX (`/` or `Cmd/Ctrl+K` to focus, Arrow keys to navigate, `Enter` to insert into chart or preview).  
* Live filtering of results from the local chord database and dynamic generator.

### FR-2: Collapsible Transcript / Text Parser (with Optional Local Ollama Cleanup)

* Collapsible drawer/panel allowing users to paste raw chord-over-lyrics text, plain chord progressions (`| Dm7 | G7 | Cmaj7 |`), or unstructured spoken/written transcripts.  
* **Deterministic Offline Parser:** Always-available regex \+ tokenization engine using `tonal` to detect valid chord symbols, barlines, section headers (`[Verse]`, `[Chorus]`), and optional lyrics.  
* **Optional Local Ollama Integration:** Toggleable enhancement that sends pasted raw text to a local Ollama endpoint (loopback port 11434, generate API) with a strict structured prompt to normalize typos, infer section labels, and strip conversational filler. Must gracefully degrade to the deterministic parser if Ollama is unreachable, disabled, or times out.

### FR-3: Multi-Voicing Switcher for Jazz & Complex Chords

* Every chord card displays an inline voicing switcher (e.g., `< 2 / 7 >` or compact dropdown/chip strip) to cycle through available shapes.  
* Supports standard open/barre shapes alongside jazz/complex voicings: Drop 2, Drop 3, Shell (3rd/7th), Rootless, Quartal, and Slash chords.  
* Displays fret span, starting fret, fingerings, string muting (`x`), open strings (`0`), and interval labels (R, 3, 5, 7, 9, 11, 13).

### FR-4: Auto-Voice Leading & Default Positions

* **Position Modes:** Users can set a chart-wide default position preference (`Open / Low`, `Mid Neck (Frets 3–7)`, `Upper Neck (Frets 7–12)`, or `Auto Voice-Lead`).  
* **Auto-Voice Leading Algorithm:** When enabled, selects the voicing for each chord that minimizes total fret movement and preserves common tones relative to the preceding chord in the progression, while penalizing excessive finger stretches (\> 4 frets) and awkward string skips.  
* Manual user override pins a specific voicing on a card so global re-optimization does not overwrite it.

### FR-5: Interactive 3-Column+ Dynamic Responsive CSS Grid

* Primary chart workspace uses CSS Grid:  
  * Mobile (\< 640px): 1–2 columns.  
  * Tablet (640px–1024px): 2–3 columns.  
  * Desktop (\>= 1024px): 3+ columns (configurable user density slider: 3, 4, 5, or 6 columns via `grid-template-columns: repeat(var(--cols), minmax(0, 1fr))`).  
* Drag-and-drop card reordering, inline chord duplication/deletion, section divider headers, and click-to-audition.

### FR-6: Web Audio API Synthesizer for Chord & Scale Playback

* Zero-sample-dependency synthesis using the Web Audio API (no external MP3/WAV packs required).  
* Plucked guitar timbre modeled via Karplus-Strong algorithm or filtered sawtooth/triangle oscillators with ADSR envelope and gentle low-pass body resonance.  
* Playback controls: Click card to strum (with configurable strum delay, e.g., 25–45ms per string for realistic downstroke), Upstroke toggle, Arpeggio mode, and Stop/Mute.  
* Master volume control and playback synced to the currently active tuning.

### FR-7: Import / Export via Structured JSON

* Lossless save/load of entire chart projects as versioned `.json` files.  
* Schema includes metadata (title, artist, BPM, key, active tuning), grid density preference, ordered sections, individual chord cards (symbol, pinned voicing fret array, fingerings, optional lyric snippet), and optional theory/scale context.  
* Schema validation on import with clear, actionable error messages for malformed files.

### FR-8: Print / Export to PDF & PNG (No Top-Fret Clipping)

* Dedicated `@media print` stylesheet that hides navigation chrome, search bars, and collapsible drawers, locking the chart to a clean multi-column grid with `break-inside: avoid` on every chord card.  
* **No Top-Fret Clipping Guarantee:** SVG diagrams enforce explicit top padding / safe `viewBox` offsets (extra vertical headroom above fret 0 / nut for open-string `○`, muted `×` markers, and thick nut bar) so neither browser print engines nor rasterized PNG exports clip top elements.  
* Client-side PNG export (high-DPI 2x/3x scale via offscreen `<canvas>` serialization of SVG/DOM) and PDF export (native browser print-to-PDF or Tauri print dialog).

### FR-9: Dynamic Alternate Tuning Transposition

* Built-in tuning presets: Standard (`E2 A2 D3 G3 B3 E4`), E-flat / Half-Step Down (`Eb2 Ab2 Db3 Gb3 Bb3 Eb4`), Drop D (`D2 A2 D3 G3 B3 E4`), Double Drop D, Open G (`D2 G2 D3 G3 B3 D4`), Open D (`D2 A2 D3 F#3 A3 D4`), and DADGAD, plus custom per-string pitch editor.  
* **Two Modes:**  
1. *Shape Transposition (Pitch Shift):* Keeps the same chord name and recalculates playable fingerings dynamically for the new open-string pitches.  
2. *Keep Shapes (Re-label):* Keeps the physical fret shapes and updates the sounding chord symbols (useful for E-flat tuning or capo workflows).

### FR-10: Beginner-Friendly Interactive Onboarding Tour

* ## **First-Run Guided Walkthrough:** Automatically offers a skippable, non-blocking interactive spotlight tour on a user's first launch (tracked locally via `onboardingCompleted` preference) that introduces Lucille's core workflow in plain, jargon-free language.

* ## **Step-by-Step Interactive Checkpoints (5–7 Steps):**

1. ## **Welcome & Sample Chart:** Pre-loads a beginner-friendly 4-chord progression (e.g., `C – G – Am – F`) so the user sees an immediately playable chart rather than an empty canvas.

2. ## **Global Chord Search:** Highlights the search bar (`/` or `Cmd/Ctrl+K`) and prompts searching or adding a chord.

3. ## **Reading a Chord Diagram:** Briefly explains string layout, fret numbers, finger dots, open (`0`), and muted (`x`) strings.

4. ## **Voicing Switcher:** Demonstrates cycling between shapes (e.g., open vs. barre) with the inline `< 1 / N >` control.

5. ## **Audition & Playback:** Points out the play button on a card and the transport bar so users can hear the chord via Web Audio.

6. ## **Transcript Parser & Alternate Tunings:** Introduces the collapsible paste drawer and tuning selector as optional next-level tools.

## **Library & Offline Saving:** Reassures beginners that charts save automatically on-device with zero sign-up required.

## **Language & Theme Customization:** Highlights the toolbar/Settings locale switcher (UI language \+ Anglo/Solfege/German note naming) and the theme selector (Light, Dark, System, and extra curated themes) so users immediately know they can personalize readability and notation.

* ## **Controls & Accessibility:** Includes **Next**, **Back**, **Skip Tour**, and step progress dots (e.g., `3 / 7`); supports keyboard navigation (`ArrowRight`, `ArrowLeft`, `Escape` to dismiss), focus trapping within the active popover, and ARIA live announcements.

* ## **Replay Anytime:** Available on demand from the Help / `?` menu ("Restart Beginner Tour") without overwriting or deleting existing user charts.

* ## **Graceful Degradation:** If a highlighted UI element is collapsed or hidden (e.g., mobile viewport or closed drawer), the tour automatically scrolls/expands it or centers the step tooltip cleanly without breaking layout.

* ## 

* ## \#\#\# FR-11: Internationalization (i18n) & Localization (l10n)

* ## \- **Multi-Language UI Support:** Full translation coverage for all navigation, toolbars, modals, onboarding tour steps, tooltips, error states, and print/export headers. Initial launch targets English (`en`), Spanish (`es`), French (`fr`), German (`de`), Japanese (`ja`), and Portuguese (`pt-BR`), with an extensible locale catalog.

* ## \- **Music-Theory & Chord-Notation Localization:**

* ##   \- Supports **Anglo-American** (`C, D, E, F, G, A, B`), **Solfege / Romance** (`Do, Ré, Mi, Fa, Sol, La, Si`), and **German** (`C, D, E, F, G, A, H` with `B` for Bb) note-naming systems independently of the UI language.

* ##   \- Localizes chord quality descriptions, interval labels, and onboarding/help prose while preserving canonical English chord symbols inside the underlying JSON schema for lossless cross-locale import/export.

* ## \- **Locale Switcher & Offline Persistence:** Accessible from Settings and the top toolbar; defaults to the OS/browser locale (`navigator.language`) with instant live switching (no app reload) and persists locally for 100% offline use.

* ## \- **RTL, Formatting & Typography Readiness:** Supports right-to-left (RTL) layout mirroring via CSS logical properties (`inline-start`/`inline-end`), locale-aware date/number formatting (`Intl.DateTimeFormat`, `Intl.NumberFormat`), and system font fallbacks for CJK scripts.

* ## 

### FR-12: Theme Customization & Visual Appearance

* **Core Appearance Modes:** Supports **Light**, **Dark**, and **System** (automatically follows OS `prefers-color-scheme` changes in real time without app reload).  
* **Curated Extra Themes:** Ships with built-in offline themes tailored for studio, stage, and print-friendly workflows (e.g., **Warm Paper / Sepia** for reduced eye strain, **High Contrast** for WCAG AAA legibility, **Midnight Stage / OLED** for dark live-gig environments, and **Vintage Sunburst / Studio** accent theme).  
* **Live Preview & Quick Switcher:** Accessible from both the top toolbar quick menu and Settings modal with instant live application and zero flicker on startup.  
* **SVG Diagram & Chart Synchronization:** All fretboard SVGs, chord diagrams, Barry Harris tonic/diminished color coding, tuner tolerance bands, and focus rings dynamically inherit active theme tokens.  
* **Print Safety Override:** Print/PDF exports automatically normalize to high-contrast light/ink-saving styling regardless of the active on-screen dark or custom theme, preserving zero top-fret clipping.  
* **Offline Persistence:** Selected theme mode (`light`, `dark`, `system`, or extra theme ID) and optional reduced-motion preference persist locally in `localStorage` with zero external asset fetches.

## **1.4 Non-Functional Requirements (NFR)**

* **Offline-First:** 100% of core features work with zero internet connectivity. Zero telemetry, zero external CDN dependencies at runtime.  
* **Performance:** Search filtering \< 16ms; voicing recalculation / voice-leading pass for a 32-chord chart \< 50ms; audio trigger latency \< 20ms; chord-to-scale computation \< 2ms.  
* **Packaging:** Runs identically as a static web app (PWA / local Vite bundle) and as a lightweight native desktop app via Tauri v2 (\< 15MB binary target).  
* **Accessibility:** Keyboard navigable grid and search bar, high-contrast light/dark themes, ARIA labels on interactive fretboard cards.

\---

# PART 2: Music Theory & Scale Engine Specification (PRD Addendum)

## 2.1 Feature Goals

Enable guitarists, songwriters, and jazz players to visualize, analyze, and practice **scales and harmonic systems directly alongside chord charts and voicings**—completely offline, with zero runtime API calls.

## 2.2 Supported Scale & Harmony Systems

1. **Diatonic Major Scale & All 7 Modes**  
* **Ionian** (Major) — `1 2 3 4 5 6 7`  
* **Dorian** — `1 2 b3 4 5 6 b7`  
* **Phrygian** — `1 b2 b3 4 5 b6 b7`  
* **Lydian** — `1 2 3 #4 5 6 7`  
* **Mixolydian** — `1 2 3 4 5 6 b7`  
* **Aeolian** (Natural Minor) — `1 2 b3 4 5 b6 b7`  
* **Locrian** — `1 b2 b3 4 b5 b6 b7`  
1. **Melodic Minor Scale (Jazz Minor) & All 7 Modes**  
* **Melodic Minor** — `1 2 b3 4 5 6 7`  
* **Dorian b2** (Phrygian \#6) — `1 b2 b3 4 5 6 b7`  
* **Lydian Augmented** — `1 2 3 #4 #5 6 7`  
* **Lydian Dominant** (Overtone) — `1 2 3 #4 5 6 b7`  
* **Mixolydian b6** (Aeolian Dominant) — `1 2 3 4 5 b6 b7`  
* **Locrian \#2** (Half-Diminished) — `1 2 b3 4 b5 b6 b7`  
* **Altered** (Super Locrian) — `1 b2 b3 b4 b5 b6 b7`  
1. **Barry Harris 6th-Diminished Scale Systems (8-Note Scales)**  
* **Major 6th-Diminished:** `1 2 3 4 5 #5/b6 6 7` (Major 6 chord \+ Diminished 7 chord built a half-step below the root / on the 7th)  
* **Minor 6th-Diminished:** `1 2 b3 4 5 #5/b6 6 7` (Minor 6 chord \+ Diminished 7 chord)  
* **Dominant 7th-Diminished:** `1 2 3 4 5 b6 b7 7` (Dominant 7 chord \+ Diminished 7 chord)  
* **Dominant 7 b5-Diminished:** `1 2 3 4 b5 b6 b7 7` (Whole-tone-adjacent 8-note dominant scale)  
* **Core Harmonic Rules:**  
  * **Alternating Chord Harmonization:** Every odd scale degree (1, 3, 5, 7 in 1-indexed 8-note numbering) harmonizes as the **Tonic/6th/7th chord**; every even degree (2, 4, 6, 8\) harmonizes as the **Diminished 7th chord**.  
  * **4-Way Close & Drop-2 Support:** Users can toggle between close-position inversions and Drop-2 voicings across adjacent string sets (6-5-4-3, 5-4-3-2, 4-3-2-1).  
  * **Borrowed Notes (Single-Note Borrowing):** Visualize the 1-note borrow rule (moving one note from the Tonic to the Diminished chord or vice versa) to produce standard 7th chords, minor 7th b5, and dominant 9/13 substitutions.

## 2.3 User-Facing Features & Workflows

* **Chord-to-Scale Suggestion Bar:** Selecting any chord in a chart automatically displays ranked compatible scales (Primary, Secondary/Color, Barry Harris option) via a compact chip strip.  
* **Scale & Mode Switcher:** Dropdown/pill selector for root note, scale family (Major Modes, Melodic Minor, Barry Harris 6th-Diminished), and specific mode/system.  
* **Side-by-Side Scale & Chord Mapping:** Toggleable fretboard overlay showing active chord tones, non-chord scale tones, optional avoid notes, and Barry Harris Tonic vs. Diminished color-coding.  
* **Barry Harris Harmony Table Drawer:** Interactive reference table showing all 8 harmonized scale degrees in the selected key, their chord symbols, degree role (Tonic vs. Diminished), interval formula, and one-click preview/playback via the Web Audio API synthesizer.  
* **Custom Scale Playback:** Play the selected scale ascending/descending or arpeggiate any Barry Harris harmonized chord block directly through the Web Audio synthesizer.  
* **Chart-Level Key & Scale Context:** Each song/chart JSON stores an optional `keyCenter` and per-measure `scaleOverride` so users can save exact modal or Barry Harris analyses with their charts.

## 2.4 Barry Harris 6th-Diminished Harmony Table (Key of C Reference)

Dynamically transposable to all 12 keys:

| Degree | Note | Role | Chord Symbol (Maj 6-Dim) | Notes | Chord Symbol (Min 6-Dim) | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| 1 | C | Tonic | **C6** | C–E–G–A | **Cm6** | C–Eb–G–A |
| 2 | D | Diminished | **D°7** | D–F–Ab–B | **D°7** | D–F–Ab–B |
| 3 | E / Eb | Tonic | **C6/E** | E–G–A–C | **Cm6/Eb** | Eb–G–A–C |
| 4 | F | Diminished | **F°7** | F–Ab–B–D | **F°7** | F–Ab–B–D |
| 5 | G | Tonic | **C6/G** | G–A–C–E | **Cm6/G** | G–A–C–Eb |
| 6 | Ab | Diminished | **Ab°7** | Ab–B–D–F | **Ab°7** | Ab–B–D–F |
| 7 | A | Tonic | **C6/A** (Am7) | A–C–E–G | **Cm6/A** (Am7b5) | A–C–Eb–G |
| 8 | B | Diminished | **B°7** | B–D–F–Ab | **B°7** | B–D–F–Ab |

\---

# PART 3: Technical Requirement Document (TRD)

## 3.1 System Architecture

* **Frontend Framework:** Svelte 5 (Runes: `$state`, `$derived`, `$effect`) \+ Vite \+ TypeScript (strict mode).  
* **Desktop Shell:** Tauri v2 (Rust backend) for native file dialogs (JSON/PNG/PDF save), local filesystem persistence, and bypassing browser CORS issues when communicating with a local Ollama server.  
* **Compute / Theory Core:** TypeScript libraries in-browser, with an optional Rust \-\> WebAssembly (`wasm-bindgen`) module for heavy voicing-search and dynamic programming voice-leading optimization on complex alternate tunings.  
* **Core Libraries:**  
  * `@tombatossals/chords-db`: Canonical dictionary of standard-tuning guitar chord voicings and fingerings.  
  * `tonal` (v6.x, ESM-first, \~40 kB gzipped, zero network calls): Music theory engine for chord symbol parsing, interval computation, enharmonic spelling, transposition, and custom scale registration.  
  * `svguitar`: Customizable SVG guitar chord diagram renderer (configured with custom top-margin/viewBox guardrails to prevent clipping).

## 3.2 Module Breakdown3.2 Module Breakdown

### G. Modular Multi-View Arrangement Presentation Engine (`src/lib/multiview/`)

* ## **MultiViewContainer.svelte:** Svelte 5 component managing switchable single views (interactive chord charts, staff notation with labeled pitch names, tab lines) and the combined **3-in-1 View** layout.

* ## **StaffNotationRenderer.svelte:** Renders standard treble/bass clef notation with optional explicit pitch name badges (e.g., C4, G4) synchronized with active chord symbols and pitch sets.

* ## **TablatureRenderer.svelte:** Renders multi-string guitar/bass TAB synchronized with chord voicings and fingering arrays.

* ## **Sync Engine:** Reactive event bus connecting playhead position, chord selection, and transport state across all active view panels in real time.

### A. State Store & Persistence (`src/lib/stores/`)

* `chartStore.svelte.ts`: Reactive Svelte 5 store holding `ChartProject` (sections, cards, tuning, grid columns, voice-leading mode).  
* `theoryStore.svelte.ts`: Reactive Svelte 5 store computing `activeScale`, `fretboardOverlay` (6×24 matrix mapped to active tuning), and `barryHarrisTable` (dynamically transposed 8-row harmony table).  
* Automatic debounced persistence to `localStorage` / IndexedDB (web) or Tauri `plugin-fs` (desktop).

### B. Chord Parser & Ollama Bridge (`src/lib/parser/`)

* `deterministicParser.ts`: Regex tokenizer scanning lines for `tonal.Chord.get(token).empty === false`, extracting section markers and optional lyric lines.  
* `ollamaClient.ts`: Sends raw transcript to local Ollama generate endpoint with `format: "json"` and an `AbortController` timeout (default 15s). Validates returned JSON before feeding into `deterministicParser.ts`.

### C. Voicing Engine & Alternate Tuning Solver (`src/lib/voicing/`)

* **Standard Tuning:** Looks up canonical shapes from `@tombatossals/chords-db`.  
* **Alternate Tunings (Drop D, Open G/D, DADGAD, Custom):** Uses `tonal` to compute target pitch classes (required: root, 3rd, 7th, extensions; optional: 5th) and runs a bounded backtracking / constraint solver across strings 6→1 for frets `0..15` enforcing max fret span of 4, mute/open string rules, and guide-tone coverage.  
* **Auto-Voice Leading (Viterbi / Dynamic Programming):**  
  * `C(A, B) = w1 * |avgFret(A) - avgFret(B)| + w2 * maxJump(A, B) - w3 * commonToneCount(A, B) + w4 * stretchPenalty(B)`

### D. Theory Engine & Custom Scale Registration (`@lucille/theory-engine`)

* Registers Barry Harris 8-note scales via `ScaleType.add(...)` in `tonal.js`:  
  * `barry harris major 6th diminished` (`bh6dim`): `["1P", "2M", "3M", "4P", "5P", "6m", "6M", "7M"]`  
  * `barry harris minor 6th diminished` (`bhm6dim`): `["1P", "2M", "3m", "4P", "5P", "6m", "6M", "7M"]`  
  * `barry harris dominant 7th diminished` (`bh7dim`): `["1P", "2M", "3M", "4P", "5P", "6m", "7m", "7M"]`  
  * `barry harris dominant 7 b5 diminished` (`bh7b5dim`): `["1P", "2M", "3M", "4P", "5d", "6m", "7m", "7M"]`  
* **Chord-to-Scale Matcher:** Parses active chord with `Chord.get(symbol)`, scores candidate scales by chord-tone coverage (100% for Primary), diatonic key signature fit, and Barry Harris pairing rules. Performance target: \< 2 ms per computation (memoized).

### E. Rendering & Anti-Clipping Export Pipeline (`src/lib/export/`)

* **SVG ViewBox Guardrail:** Wraps `svguitar` output with explicit top-offset padding (`topPadding = 28px`) above the nut line for `○`/`×` markers and fret labels. Shifts internal coordinates inside an expanded `viewBox="0 0 W H"` so Canvas/Print clipping is structurally impossible.  
* **PNG Export:** Serializes normalized SVG/card layout onto a 2x/3x DPR `<canvas>` and triggers download (or Tauri `plugin-dialog` save).  
* **PDF / Print Export:** Uses CSS `@media print` with `@page { margin: 12mm; }`, `break-inside: avoid`, and vector SVG output.

### F. Web Audio API Synthesizer (`src/lib/audio/`)

* `guitarSynth.ts`: Lazily initializes `AudioContext` on first user gesture.  
* Generates plucked-string audio per active string using MIDI note numbers derived from `tuning[stringIndex] + fret`.  
* Consumes `MappedScaleResult.notes` and `BarryHarrisHarmonyRow.notes` directly for step-by-step scale playback and block-chord auditioning.

## 3.3 Core TypeScript Interfaces (`@lucille/theory-engine`)

`export type ScaleFamily = "major_mode" | "melodic_minor" | "barry_harris";`

`export interface ScaleDefinition {`  
  `id: string;`  
  `name: string;`  
  `family: ScaleFamily;`  
  `intervals: string[];`  
  `aliases: string[];`  
  `avoidDegrees?: number[]; // 1-indexed`  
`}`

`export interface MappedScaleResult {`  
  `root: string;`  
  `scale: ScaleDefinition;`  
  `notes: string[];`  
  `intervals: string[];`  
  `chordToneMatches: string[];`  
  `scaleOnlyNotes: string[];`  
  `fretboardPositions: FretPosition[];`  
`}`

`export interface FretPosition {`  
  `string: number; // 1 (high E) to 6 (low E)`  
  `fret: number;   // 0..24`  
  `note: string;`  
  `interval: string;`  
  `role: "root" | "chord_tone" | "scale_tone" | "bh_tonic" | "bh_diminished" | "avoid";`  
`}`

`export interface BarryHarrisHarmonyRow {`  
  `degree: number;        // 1..8`  
  `note: string;`  
  `role: "tonic" | "diminished";`  
  `chordSymbol: string;   // e.g. "C6", "Ddim7"`  
  `notes: string[];`  
  `drop2VoicingHint: string;`  
`}`

## 3.4 Structured JSON Schema (v1 \+ Theory Context Extension)

`{`  
  `"schemaVersion": "1.0.0",`  
  `"meta": {`  
    `"title": "Autumn Leaves (Jazz Comping)",`  
    `"artist": "Standard",`  
    `"bpm": 120,`  
    `"key": "G minor",`  
    `"createdAt": "2026-12-23T03:53:00Z",`  
    `"updatedAt": "2026-12-23T03:53:00Z"`  
  `},`  
  `"settings": {`  
    `"gridColumns": 4,`  
    `"tuning": ["E2", "A2", "D3", "G3", "B3", "E4"],`  
    `"tuningPreset": "standard",`  
    `"voiceLeadingMode": "auto",`  
    `"ollamaEnabled": false,`  
    `"ollamaModel": "llama3.2"`  
  `},`  
  `"theoryContext": {`  
    `"keyCenter": "C",`  
    `"defaultScaleFamily": "barry_harris",`  
    `"showAvoidNotes": false,`  
    `"showBarryHarrisRoles": true`  
  `},`  
  `"sections": [`  
    `{`  
      `"id": "sec-a",`  
      `"label": "A Section",`  
      `"chords": [`  
        `{`  
          `"id": "ch-1",`  
          `"symbol": "Cm7",`  
          `"scaleOverride": "barry harris minor 6th diminished",`  
          `"pinnedVoicing": false,`  
          `"voicing": {`  
            `"frets": [-1, 3, 5, 3, 4, 3],`  
            `"fingers": [0, 1, 3, 1, 2, 1],`  
            `"baseFret": 3,`  
            `"barres": [3],`  
            `"label": "A-shape barre"`  
          `},`  
          `"lyric": "The falling leaves..."`  
        `}`  
      `]`  
    `}`  
  `]`  
`}`

## 3.5 Security & Privacy Constraints

* **Local-Only Data:** No user charts, lyrics, or transcripts ever leave the machine.  
* **Ollama Network Boundary:** Local requests restricted strictly to loopback (`localhost`, port 11434\) unless explicitly overridden by the user in settings.  
* **Safe Parsing:** Strictly sanitize all imported JSON and rendered chord/lyric text via Svelte's default text escaping (never use `{@html}` on untrusted transcript or JSON content).

## 3.6 Verification, Testing & Implementation Milestones

* **Unit Tests (Vitest):** Verify exact pitch-class output and enharmonic spelling for all 7 Major modes, 7 Melodic Minor modes, and 4 Barry Harris 8-note scales across all 12 keys; assert alternating Tonic/Diminished roles on degrees 1–8 for every Barry Harris system; validate standard and alternate tuning coordinate mapping against known CAGED and Drop-2 shapes.  
* **Phase 1 (Core Web MVP):** Svelte 5 \+ Vite \+ TypeScript setup, `@tombatossals/chords-db` \+ `tonal` \+ `svguitar`, search bar, 3+ column CSS Grid, structured JSON import/export.  
* **Phase 2 (Parser, Audio, Voicings & Theory Engine):** Collapsible transcript parser, multi-voicing switcher, Web Audio API strum synthesizer, auto-voice leading DP solver, and `@lucille/theory-engine` with Barry Harris harmony table.  
* **Phase 3 (Alternate Tunings & Export Polish):** E-flat / Drop D / Open tuning solver (optional Rust/WASM acceleration), anti-clipping SVG viewBox normalizer, PDF/PNG export.  
* **Phase 4 (Desktop & Local AI):** Tauri v2 packaging, native file dialogs, optional local Ollama cleanup integration.

## 3.7 Advanced Music Theory Specifications: Harmonic Analysis, Progression Parsing, Walking Basslines & Euclidean Rhythms

### 3.7.1 Roman Numeral Analysis Engine

* **Functional Context & Key Center Detection:** Given a chart's `theoryContext.keyCenter` (or inferred automatically from tonic resolution, cadence density, and diatonic pitch-class overlap), every chord symbol is mapped to a diatonic or chromatic Roman numeral label relative to the active key (Major, Natural Minor, Harmonic Minor, or Melodic Minor).  
* **Chord Quality & Case Convention:**  
  * Uppercase numerals denote major/dominant/augmented quality (`I`, `IV`, `V`, `V7`, `V+`); lowercase numerals denote minor/diminished quality (`ii`, `iii`, `vi`, `vii°`, `iiø7`).  
  * Extensions, alterations, and inversions are preserved in superscript/figured notation (e.g., `IΔ7`, `ii7`, `V7b9`, `vii°7/ii`, `I6/4`).  
* **Secondary Functions & Modal Interchange:**  
  * **Secondary Dominants & Leading-Tone Chords:** Detect tonicizing `V7/x` and `vii°7/x` targets (e.g., `A7 → Dm7` in C major annotated as `V7/ii`).  
  * **Tritone Substitutions:** Flag dominant chords whose root is a tritone (6 semitones) from the expected dominant (e.g., `Db7 → CΔ7` annotated as `subV7/I`).  
  * **Borrowed Chords (Modal Interchange):** Identify chords borrowed from parallel modes (e.g., `bVI`, `bVII`, `iv7`, `bIIΔ7`) and annotate the source mode (Aeolian, Dorian, Phrygian, Lydian, etc.).  
* **Harmonic Function Tagging:** Classify each chord as **Tonic (T)**, **Subdominant / Predominant (SD)**, or **Dominant (D)** to drive visual color-coding on chord cards and progression timelines.

### 3.7.2 Chord Progression Parsing & Parsing Engines

* **Multi-Stage Deterministic Pipeline:**  
1. **Lexical Tokenization:** Split raw text, transcripts, bar-line charts (`| Dm7 | G7 | CΔ7 |`), or Roman numeral shorthand (`ii - V - I`) into normalized tokens while preserving measure boundaries, beat subdivisions, repeat signs (`%` , `||`), and section headers (`[Verse]`, `[Chorus]`).  
2. **AST / Grammar Parsing:** Parse each chord token into a structured Abstract Syntax Tree (`ParsedChordNode`): `root`, `quality`, `extensions[]`, `alterations[]`, `bassNote` (slash chords), `beatPosition`, `durationBeats`, and optional `romanNumeral`.  
3. **Canonical Normalization & Enharmonic Disambiguation:** Standardize synonyms (`M7`/`maj7`/`Δ7`, `m7b5`/`ø7`, `-`/`m`/`min`) and enforce key-consistent enharmonic spelling (e.g., `Db` vs `C#` in flat vs sharp keys).  
4. **Cadence & Turnaround Recognition:** Match sliding n-gram windows against known jazz and popular progression templates (`ii-V-I`, `iiø7-V7b9-i`, `I-vi-ii-V`, `iii-vi-ii-V`, `12-bar blues`, `Rhythm Changes A/B`, `Andalusian cadence`, `Backdoor ii-V`).  
* **Optional Local LLM Cleanup (Ollama):** When enabled in settings, raw unstructured transcripts may be pre-normalized via local `localhost:11434` before entering the deterministic parser. LLM output is strictly re-validated by the deterministic AST parser—never trusted directly for pitch classes or voicing lookups.

### 3.7.3 Walking Bassline Generation Engine

* **4-Beat Harmonic Interpolation Model:** Generates idiomatic quarter-note (4/4) or triplet/quarter-note (3/4) walking basslines across any parsed chord progression using range-constrained MIDI pitch selection (default guitar bass register `E2–D4`, or standard bass register `E1–G3`).  
* **Beat-by-Beat Voice-Leading Rules:**  
  * **Beat 1 (Strong Anchor):** Target the chord root (or explicit slash-chord bass note) on chord changes.  
  * **Beat 2 & Beat 3 (Harmonic Outline):** Select chord tones (3rd, 5th, 7th), passing tones from the active scale/mode (including Barry Harris 6th-diminished passing tones when `defaultScaleFamily: "barry_harris"`), or neighbor tones to maintain smooth stepwise contour.  
  * **Beat 4 (Approach Tone):** Lead directly into the next chord's Beat 1 target via one of four selectable strategies:  
    * *Diatonic step* (scale tone a step above or below target).  
    * *Chromatic approach* (half-step above or below target).  
    * *Dominant 5th approach* (perfect 5th above or 4th below target).  
    * *Enclosure / chromatic double-neighbor* (configurable for bebop feel).  
* **Web Audio & Notation Integration:** Output playable MIDI/Web Audio events synchronized with the chord synthesizer, plus optional fret/string coordinates for rendering bassline TAB alongside chord diagrams.

### 3.7.4 Euclidean Rhythmic Pattern Analysis & Generator

* **Bjorklund / Euclidean Algorithm `E(k, n)`:** Distributes `k` active pulses (onsets) as evenly as possible across `n` total steps (subdivisions) using Bjorklund's iterative grouping algorithm (e.g., `E(3, 8)` → `[1,0,0,1,0,0,1,0]` tresillo; `E(5, 8)` → `[1,0,1,1,0,1,1,0]` cinquillo; `E(5, 16)` → Bossa Nova-like pattern).  
* **Phase Rotation & Analysis:** Support cyclic rotation `E(k, n, r)` to align strong beats and compute rhythmic descriptors for any pattern:  
  * **Onset Density:** `k / n`.  
  * **Evenness & Inter-Onset Intervals (IOIs):** Interval distribution vector between consecutive pulses.  
  * **Syncopation / Off-Beat Index:** Proportion of pulses falling on weak metrical subdivisions.  
  * **Mirror & Complement Detection:** Identify inverted patterns `E(n - k, n)` and retrograde symmetry.  
* **Comping & Strumming Application:** Map Euclidean pulse arrays directly onto the Web Audio API chord playback engine and bassline scheduler so users can audition jazz comping grooves, Bossa Nova/Son clave feels, and polyrhythmic practice loops completely offline.

## 3.8 Live Pitch-Detection & Chromatic/Instrument Tuner Module

### 3.8.1 Web Audio API Microphone Stream Handling

* **Permission & Capture:** Request mono audio input via `navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })` to avoid DSP artifacts that distort harmonic content and pitch accuracy.  
* **Audio Graph Pipeline:** Route `MediaStreamAudioSourceNode` through an optional pre-conditioning `BiquadFilterNode` (band-pass / high-pass \+ low-pass tuned to the active instrument's fundamental range) into an `AnalyserNode` (or dedicated `AudioWorkletNode` for off-main-thread DSP processing).  
* **Lifecycle & Resource Safety:** Explicitly stop all `MediaStreamTrack` instances and disconnect/close audio nodes when the tuner is paused, closed, or the view unmounts. Handle `NotAllowedError`, `NotFoundError`, and `OverconstrainedError` gracefully with clear, offline-safe fallback messaging.  
* **100% Local Processing:** All audio frames remain strictly in memory on the client device; zero audio data is recorded, persisted, or transmitted.

### 3.8.2 Pitch Detection Engines (FFT & Autocorrelation)

* **Primary Engine — Time-Domain Autocorrelation / YIN-style:**  
  * Compute normalized difference / autocorrelation over sliding buffers (e.g., `2048`–`4096` samples at 44.1/48 kHz) to accurately isolate the fundamental frequency `f0` even when upper harmonics are louder than the fundamental (common on acoustic guitars and bass).  
  * Apply **parabolic interpolation** around the selected lag peak for sub-sample period resolution and sub-cent precision.  
  * Use a configurable **confidence/clarity threshold** and **RMS amplitude gate** (noise floor) to suppress spurious readings during silence, fret noise, or decay tails.  
* **Secondary Engine — FFT / Spectral Analysis:**  
  * Use `AnalyserNode.getFloatFrequencyData()` (FFT size `4096`–`8192`) for visual spectrum/strobe feedback and optional **Harmonic Product Spectrum (HPS)** cross-checking to prevent octave-jump errors.  
* **Post-Processing & Stabilization:**  
  * Apply a short **median filter / exponential moving average (EMA)** to detected frequencies to prevent needle jitter while maintaining fast attack response for live tuning.

### 3.8.3 Target Note-Frequency Calibration (Standard & Alternate Tunings)

* **Reference Pitch Calibration:** Configurable `A4` concert pitch slider (default `440.0 Hz`, adjustable `415 Hz`–`466 Hz` including `432 Hz` and `442 Hz` presets).  
* **Equal Temperament Conversion:**  
  * Compute MIDI note number from detected frequency: `m = 69 + 12 * log2(f / A4)`.  
  * Compute target frequency for nearest pitch class: `f_target = A4 * 2^((round(m) - 69) / 12)`.  
  * Compute tuning offset in cents: `cents = 1200 * log2(f / f_target)`.  
* **Standard & Alternate Tuning Presets:**  
  * Built-in dictionary of tuning presets mapped as arrays of MIDI note numbers/labels (e.g., **Standard** `E2-A2-D3-G3-B3-E4`, **Drop D** `D2-A2-D3-G3-B3-E4`, **Eb / Half-Step Down**, **D Standard**, **DADGAD**, **Open G**, **Open D**, **Open E**).  
  * Support custom user-defined tunings persisted in `localStorage` / structured JSON export alongside chord charts.

### 3.8.4 Dedicated Instrument Tuning Profiles

Each profile optimizes DSP parameters, filter cutoffs, and target string layouts:

* **Acoustic / Electric Guitar (6-String, 7-String option):**  
  * *Range:* \~`70 Hz` – `1200 Hz` (covering down to Drop A/B on 7-strings).  
  * *DSP Config:* `2048`–`4096` sample buffer; high-pass `60 Hz`, low-pass `1400 Hz`.  
  * *Profiles:* Standard, Drop D, Half-Step Down, DADGAD, Open G, Open D.  
* **Classical Guitar (Nylon-String):**  
  * *Range:* \~`75 Hz` – `1100 Hz`.  
  * *DSP Config:* Slightly lower RMS gate and longer smoothing window to accommodate softer attack and faster high-string decay on nylon strings.  
  * *Profiles:* Standard, Drop D (common classical repertoire).  
* **Bass Guitar (4-String & 5-String):**  
  * *Range:* \~`30 Hz` – `400 Hz` (covering low `B0` at `30.87 Hz` and `E1` at `41.20 Hz`).  
  * *DSP Config:* Extended buffer (`4096`–`8192` samples) to capture full low-frequency wavelengths; tight high-pass `25 Hz`, low-pass `500 Hz` to reject ambient rumble and emphasize fundamental energy over bright string harmonics.  
  * *Profiles:* 4-String Standard (`E1-A1-D2-G2`), Drop D, 5-String Standard (`B0-E1-A1-D2-G2`).

### 3.8.5 Tuner Modes, UI Feedback & Reference Tone

* **Chromatic Mode:** Automatically snaps to the nearest 12-TET pitch across the full instrument range.  
* **Instrument-Locked / Auto-String Mode:** Highlights the nearest target string in the active tuning profile and displays directional guidance ("Tune Up" / "Tune Down" / "In Tune").  
* **Visual Indicators:** High-contrast analog needle / strobe meter showing `±50 cents` range with color-coded tolerance bands (e.g., green within `±3 cents`, amber within `±10 cents`, red outside).  
* **Reference Tone Generator:** Optional Web Audio `OscillatorNode` (triangle/sine wave with gentle envelope) to audition target string pitches by ear without using the microphone.

### 3.8.6 Tuning Preset Mode Selector & Active Tuning Model Synchronization

* **Selector Control & Modes:** Provide a dedicated **Tuning Preset Mode Selector** in the tuner header with two operating modes:  
  * **Sync with Active Chart (Default):** Automatically binds the tuner to the active chart's tuning model (`settings.tuningPreset` and `settings.tuning` in the structured JSON schema), displaying a live "Synced" indicator.  
  * **Manual Preset Override:** Allows temporarily selecting any guitar, bass, or custom preset for standalone tuning without mutating the chart; displays an "Override" badge and a one-click **Apply to Chart** action to push the selected tuning back to the active chart model.  
* **Reactive State Synchronization:** Changes to the active chart's tuning model immediately update:  
1. Target string buttons and open-string pitch labels.  
2. Calculated target frequencies (`f_target = A4 * 2^((m - 69) / 12)`) scaled by the active `A4` calibration setting.  
3. DSP band-pass filter cutoffs and buffer sizes (auto-switching between guitar and bass profiles).  
4. Reference tone generator frequencies for ear-tuning playback.  
* **Target Frequency Mapping Reference (`A4 = 440.0 Hz` baseline):**  
  * **Guitar (6-String):**  
    * **Standard** (`E2–A2–D3–G3–B3–E4`): `82.41, 110.00, 146.83, 196.00, 246.94, 329.63 Hz`  
    * **E-flat / Half-Step Down** (`Eb2–Ab2–Db3–Gb3–Bb3–Eb4`): `77.78, 103.83, 138.59, 185.00, 233.08, 311.13 Hz`  
    * **Drop D** (`D2–A2–D3–G3–B3–E4`): `73.42, 110.00, 146.83, 196.00, 246.94, 329.63 Hz`  
    * **D Standard** (`D2–G2–C3–F3–A3–D4`): `73.42, 98.00, 130.81, 174.61, 220.00, 293.66 Hz`  
    * **DADGAD** (`D2–A2–D3–G3–A3–D4`): `73.42, 110.00, 146.83, 196.00, 220.00, 293.66 Hz`  
    * **Open G** (`D2–G2–D3–G3–B3–D4`): `73.42, 98.00, 146.83, 196.00, 246.94, 293.66 Hz`  
    * **Open D** (`D2–A2–D3–F#3–A3–D4`): `73.42, 110.00, 146.83, 185.00, 220.00, 293.66 Hz`  
  * **Bass (4-String & 5-String):**  
    * **4-String Standard** (`E1–A1–D2–G2`): `41.20, 55.00, 73.42, 98.00 Hz`  
    * **4-String E-flat** (`Eb1–Ab1–Db2–Gb2`): `38.89, 51.91, 69.30, 92.50 Hz`  
    * **4-String Drop D** (`D1–A1–D2–G2`): `36.71, 55.00, 73.42, 98.00 Hz`  
    * **5-String Standard** (`B0–E1–A1–D2–G2`): `30.87, 41.20, 55.00, 73.42, 98.00 Hz`  
    * **5-String E-flat** (`Bb0–Eb1–Ab1–Db2–Gb2`): `29.14, 38.89, 51.91, 69.30, 92.50 Hz`  
* **Custom Tunings:** User-defined string arrays persist in `localStorage` / structured JSON (`settings.tuning`) and dynamically compute target frequencies through the same MIDI-to-Hz calibration formula.

### 3.8.7 Input Gain / Sensitivity Control & Noise-Floor Calibration

* **Audio Graph Gain Staging & Clipping Protection:**  
  * Insert a Web Audio `GainNode` (pre-amp stage) immediately after `MediaStreamAudioSourceNode` and ahead of the pre-conditioning `BiquadFilterNode` and `AnalyserNode` / `AudioWorkletNode`.  
  * Apply linear gain from the user-facing decibel control (`gain = 10^(gainDb / 20)`), defaulting to `0 dB` with an adjustable range of `-12 dB` to `+24 dB` to cleanly boost quiet acoustic, nylon-string, or passive pickup inputs.  
  * Place a transparent **peak-protection limiter** (a `DynamicsCompressorNode` with high ratio, fast attack, and ceiling at `-0.5 dBFS`, or a soft-knee waveshaper inside the `AudioWorkletNode`) after the `GainNode` to prevent hard digital clipping (`|x| >= 1.0`) and harmonic distortion during loud strums or transients.  
* **UI Controls & Real-Time Metering:**  
  * **Input Gain / Sensitivity Slider:** Precision slider with live `dB` readout, one-click **Reset to 0 dB** button, and tooltip clarifying that boost is applied locally after capture (while keeping browser `autoGainControl: false`).  
  * **Live Input Level Meter (dBFS):** Low-latency RMS \+ peak-hold bar meter displaying:  
    * Nominal tuning zone (green, `-24` to `-6 dBFS`).  
    * Headroom warning zone (amber, `-6` to `-1 dBFS`).  
    * Clipping indicator (red **CLIP** badge latching when peak reaches `>= -0.5 dBFS`, prompting the user to back off gain).  
    * Overlaid tick marker representing the active **Noise-Floor Gate** threshold.  
* **Noise-Floor Calibration Workflow:**  
  * **One-Click "Calibrate Noise Floor":** Captures a 1.5–2.0 second sample of room silence while prompting the user to mute the instrument, measuring both average and 95th-percentile ambient RMS energy (`RMS_noise` in dBFS).  
  * **Adaptive RMS Gate Calculation:** Automatically sets the pitch detector's amplitude gate to `RMS_gate = RMS_noise + marginDb` (default `+6 dB` to `+10 dB` margin), suppressing HVAC rumble, fret buzz, and preamp hiss without cutting off soft attack or decay tails.  
  * **Manual Fine-Tuning & Fallback:** Expose a manual **Gate Threshold** slider so players can override the calibrated value in changing acoustic environments, plus a **Reset to Profile Default** action aligned to the active instrument profile (Guitar, Classical, or Bass).  
* **Persistence & Safety Guardrails:**  
  * Persist `inputGainDb`, `noiseFloorDb`, `gateMarginDb`, and `rmsGateThresholdDb` locally in `localStorage` (and optionally in the structured JSON schema under `settings.tuner`).  
  * Display a non-blocking alert when measured `RMS_noise > -25 dBFS` (e.g., high ambient noise detected), recommending moving closer to the microphone or reducing input gain.  
  * All gain staging, limiting, and noise-floor sampling run strictly in-memory on the client device with zero audio transmitted or recorded.

  ## 3.9 Rhythmically Fluent Web Audio Playback & Accompaniment Engine

  ### 3.9.1 Engine Architecture & Lookahead Scheduler

* **Sample-Accurate Clocking:** Drive all note scheduling strictly from the Web Audio API hardware clock (`AudioContext.currentTime`) rather than `setTimeout` / `setInterval` alone, eliminating JavaScript event-loop jitter and drift over long progressions.  
* **Lookahead Scheduling Loop:** Run a lightweight scheduler timer (default `25 ms` tick interval) that looks ahead `100 ms`–`150 ms` (`scheduleAheadTime`) and pre-schedules all audio events whose target timestamp falls inside `[currentTime, currentTime + scheduleAheadTime]`.  
* **Decoupled Audio & UI Threads:** Audio synthesis and gain/filter envelopes execute on the Web Audio rendering thread, while a separate `requestAnimationFrame` loop reads the current musical position (bar, beat, subdivision) to highlight active chord cards, fretboard diagrams, and bassline TAB without blocking audio playback.  
* **Master Signal Chain:** Route all accompaniment buses through a master `GainNode` → gentle glue `DynamicsCompressorNode` → peak limiter (`-0.5 dBFS` ceiling) → `AudioContext.destination`, operating 100% locally and offline.

  ### 3.9.2 Dynamic Time Signature & Metric Engine

* **Supported Time Signatures:** Natively support simple, compound, and asymmetric/odd meters out of the box:  
  * **Simple Meters:** `3/4` (3 quarter-note beats; strong–weak–weak), `4/4` (4 quarter-note beats; strong–weak–medium–weak).  
  * **Compound Meter:** `6/8` (2 dotted-quarter macro-beats grouped as `3 + 3` eighth notes).  
  * **Asymmetric / Odd Meters:** `5/8` (selectable grouping: `3 + 2` or `2 + 3`), `7/8` (selectable grouping: `2 + 2 + 3`, `3 + 2 + 2`, or `2 + 3 + 2`).  
* **Metric Hierarchy & Accent Maps:** Represent each meter as a structured `MeterDefinition` (`numerator`, `denominator`, `subdivision`, `grouping: number[]`, `accents: number[]`) so downbeats, secondary group accents, and weak subdivisions automatically drive dynamic velocity weighting and metronome click pitch/volume.  
* **Dynamic Per-Section & Per-Measure Overrides:** Allow time signature changes at the chart level (`settings.timeSignature`), section level, or individual measure level so progressions can shift smoothly (e.g., `4/4` verse → `7/8` bridge → `6/8` chorus) without interrupting the audio clock.  
* **Euclidean & Comping Re-Mapping:** Automatically adapt Euclidean rhythmic patterns `E(k, n)` (Section 3.7.4) and comping templates when switching meters so pulse counts and step lengths align cleanly with the active measure's total subdivisions.

  ### 3.9.3 Multi-Track Voicing Playback Engine

  Run three synchronized, independently controllable instrument tracks routed through dedicated `GainNode` / `StereoPannerNode` channel strips:  
* **Chord / Comping Track:** Triggers the active chord voicing (from `chartStore`, including Barry Harris 6th-Diminished, Drop-2, and alternate-tuning shapes) using configurable rhythmic patterns (whole/half notes, jazz Freddie Green four-to-the-bar, Bossa Nova, or custom Euclidean grooves) with natural string dampening/choke envelopes between chord changes.  
* **Arpeggio Track:** Breaks the active voicing's exact string-by-string pitch set into ordered note sequences with selectable patterns (*Ascending*, *Descending*, *Pendulum / Up-Down*, *Travis Picking*, *Alberti / Broken*, and *Custom String Order*). Supports subdivision scaling (eighth notes, triplets, sixteenth notes) synchronized to the active meter.  
* **Bassline Track:** Consumes the generated root/5th/walking bassline notes (Section 3.7.3), playing on a dedicated low-passed bass synth/plucked-string voice (fundamental emphasis, tighter decay) synchronized to chord roots and Beat 4 approach tones.  
* **Per-Track Mixer Controls:** Expose independent **Mute**, **Solo**, **Volume (dB)**, **Pan**, and **Octave/Register** controls per track, persisted in `localStorage` and optional `settings.playback` JSON export.

  ### 3.9.4 Humanized Micro-Timing, Strum Offsets & Dynamics

  Eliminate robotic, quantized playback through layered, configurable humanization applied at event-scheduling time:  
* **Strum Spread Offsets:** Stagger simultaneous chord strings sequentially rather than triggering all notes at `t = 0`.  
  * Support **Downstroke** (low string → high string) and **Upstroke** (high string → low string) directions with alternating patterns.  
  * Configurable spread duration (`strumSpreadMs`, default `18 ms`–`45 ms` total, or `3 ms`–`10 ms` per string) modulated slightly by velocity (harder strums sweep faster; softer arpeggiated brushes sweep slower).  
* **Micro-Timing Jitter & Swing Feel:**  
  * **Bounded Timing Jitter:** Apply subtle zero-mean random timing offsets (`timingHumanizeMs`, default `±3 ms` to `±10 ms`) clamped so downbeats remain tightly anchored while off-beats breathe naturally.  
  * **Swing & Shuffle Ratio:** Delay even-numbered subdivisions continuously from straight (`50%`) through light jazz swing (`58%`–`62%`) to triplet shuffle (`66.7%`), respecting compound and asymmetric groupings.  
  * **Track-Specific Pocket Offset:** Allow minor push/pull bias per track (e.g., bass slightly *ahead* or *behind* the beat by `-5 ms` to `+8 ms`, comping chords slightly *laid back*) for an authentic groove pocket.  
* **Velocity Curves & Subtle Timbre Variation:**  
  * Scale per-note gain and low-pass filter cutoff using the meter's accent map plus subtle random velocity variance (`±4%`–`±10%`).  
  * Add minor per-note attack/decay variance and fractional pitch detune (`±1.5` to `±3 cents`) across chord strings to mimic real acoustic string physics and picking dynamics.  
* **Humanization Presets:** Offer one-click presets (*Tight / Quantized*, *Natural Acoustic*, *Laid-Back Jazz*, *Loose Live*) alongside fine-grained sliders.

  ### 3.9.5 Tempo Synchronization & Transport Controls

* **Global Tempo & Real-Time Changes:** Single authoritative BPM state (`40 BPM`–`240 BPM`, default `110 BPM`) shared across the metronome, Chord, Arpeggio, and Bassline tracks. Changing BPM mid-playback smoothly recalculates upcoming step durations from the next unscheduled subdivision without dropping beats or resetting the bar position.  
* **Tap Tempo:** Compute rolling median BPM from consecutive tap timestamps (auto-resetting after `2.5 s` idle) for instant song-matching.  
* **Transport & Practice Controls:**  
  * **Play / Pause / Stop**, configurable **Count-In** (1 or 2 bars in the active meter), and **A–B Loop Regions** (loop any section or bar range seamlessly).  
  * **Tempo Trainer / Auto-Ramp (Optional):** Automatically increment BPM by a configurable step (e.g., `+2` to `+5 BPM`) after every `N` completed loop cycles.  
* **Chord-Grid & UI Synchronization:** Maintain a lightweight event queue mapping scheduled `AudioContext.currentTime` timestamps to `{ measureIndex, beatIndex, subdivisionIndex, chordId }`. The `requestAnimationFrame` loop pops events as `audioCtx.currentTime` crosses each timestamp to keep the visual playhead, active chord card, fretboard overlay, and beat-indicator LEDs tightly locked to the heard audio.

## 3.10 Lightweight Project & File Organization System

### 3.10.1 Apple Notes-Style Grouping (Folders & Tags)

* **Shallow Folder Hierarchy:** Organize charts into lightweight, single-level folders (e.g., *Standards*, *Originals*, *Practice Routines*, *Lessons*) alongside built-in virtual smart views:  
  * **All Charts** (complete library view).  
  * **Pinned / Favorites** (quick-access starred charts).  
  * **Recent** (sorted by `lastOpenedAt` / `updatedAt`).  
  * **Unfiled** (charts with no assigned `folderId`).  
* **Flexible Multi-Tagging:** Support freeform, case-insensitive tags (e.g., `#jazz`, `#drop-d`, `#gig-set`, `#barry-harris`) with inline chip entry, autocomplete from existing tags, and multi-tag filtering (`ALL` / `ANY` match toggle).  
* **Non-Destructive Management:** Moving a chart between folders updates only its `folderId` reference. Deleting a folder unassigns its charts to **Unfiled** without deleting user data; removing a tag deletes only the tag association.  
* **Offline-First Persistence:** Maintain a lightweight library index in IndexedDB (web) or Tauri `plugin-fs` (desktop) referencing individual chart records so the workspace loads instantly without parsing every full voicing matrix on startup.

### 3.10.2 Project-Level Metadata

* Extend the structured JSON schema (Section 3.4) with backward-compatible library metadata stored in `meta` and mirrored in the library index:  
  * **Identity & Grouping:** `id` (UUID), `folderId` (`string | null`), `tags` (`string[]`), `pinned` (`boolean`).  
  * **Musical Summary:** `title`, `artist`, `key`, `bpm`, `timeSignature`, `tuningPreset`, `chordCount`, `sectionCount`.  
  * **Timestamps & Notes:** `createdAt`, `updatedAt`, `lastOpenedAt` (ISO 8601), and optional short `summaryNote`.  
* **Instant Filtering & Sorting:** Support client-side sorting by *Last Modified*, *Title (A–Z)*, *Artist*, *Key*, *BPM*, and *Pinned First*, combined with instant fuzzy search across title, artist, tags, and folder names (\< 16 ms target).

### 3.10.3 Main Workspace Canvas View Toggles (Grid & List Views)

* **Segmented View Toggle:** Place a persistent `Grid` / `List` toggle in the main workspace canvas toolbar, backed by keyboard shortcuts when no input is focused.  
* **Grid View:**  
  * Uses a responsive CSS Grid (`grid-template-columns: repeat(auto-fill, minmax(220px, 1fr))`) for visual browsing.  
  * Each card displays the chart title, artist, compact musical badges (Key, BPM, Tuning), up to 3 visible tag chips (with `+N` overflow), pinned indicator, and relative modified timestamp.  
* **List View:**  
  * Renders a compact, scannable row layout with sortable columns: **Title**, **Artist**, **Key**, **BPM**, **Tuning**, **Folder / Tags**, and **Modified**.  
  * Provides inline hover quick-actions: *Pin/Unpin*, *Move to Folder*, *Edit Tags*, *Duplicate*, *Export JSON*, and *Delete*.  
* **State Persistence:** Persist `viewMode` (`"grid" | "list"`), `activeFolderId`, `selectedTags`, `sortBy`, and `sortDirection` in `localStorage` via `libraryStore.svelte.ts` so the workspace restores identically across sessions.

### 3.10.4 TypeScript Interfaces (`src/lib/stores/libraryStore.svelte.ts`)

`export type WorkspaceViewMode = "grid" | "list";`  
`export type LibrarySortField = "updatedAt" | "title" | "artist" | "key" | "bpm";`

`export interface FolderRecord {`  
  `id: string;`  
  `name: string;`  
  `color?: string;`  
  `createdAt: string;`  
  `sortOrder: number;`  
`}`

`export interface ProjectMetadata {`  
  `id: string;`  
  `title: string;`  
  `artist?: string;`  
  `key?: string;`  
  `bpm?: number;`  
  `timeSignature?: string;`  
  `tuningPreset: string;`  
  `folderId: string | null;`  
  `tags: string[];`  
  `pinned: boolean;`  
  `chordCount: number;`  
  `sectionCount: number;`  
  `createdAt: string;`  
  `updatedAt: string;`  
  `lastOpenedAt: string;`  
  `summaryNote?: string;`  
`}`

`export interface LibraryFilterState {`  
  `viewMode: WorkspaceViewMode;`  
  `activeFolderId: string | "all" | "pinned" | "recent" | "unfiled";`  
  `selectedTags: string[];`  
  `tagMatchMode: "all" | "any";`  
  `searchQuery: string;`  
  `sortBy: LibrarySortField;`  
  `sortDirection: "asc" | "desc";`  
`}`  
`---`

## 3.11 Frontend UI Wireframe Mockup & Phased Implementation Plan (Svelte 5 \+ Tauri 2 \+ Rust)

### 3.11.1 Desktop & Responsive Visual Layout (ASCII Wireframe Mockup)

`+-----------------------------------------------------------------------------------------------+`  
`| [=] Lucille   [ Search chords, charts, tags... (Ctrl+K) ]   Tuning: [Std E v]  [110 BPM -/+]|`  
`|                 [Parser Drawer]  [Scale Overlay]  [Grid | List]  [Import/Export]  [Print/PDF] |`  
`+----------------------+------------------------------------------------------------------------+`  
`| LIBRARY SIDEBAR      | MAIN WORKSPACE CANVAS (Dynamic 3-col+ CSS Grid)                        |`  
`| (Collapsible)        | Active: "Autumn Leaves"  |  Key: Gm  |  4/4  |  Auto-Voice Lead: [ON]  |`  
`|                      +------------------------------------------------------------------------+`  
`| SMART VIEWS          | [v] Collapsible Transcript / Text Parser (Local Ollama Cleanup: [OFF]) |`  
`| * All Charts    (12) | +--------------------------------------------------------------------+ |`  
`| * Pinned         (3) | | Cm7   F7   Bbmaj7   Ebmaj7   |  Am7b5   D7b9   Gm6   Gm6           | |`  
`| * Recent         (5) | +--------------------------------------------------------------------+ |`  
`| * Unfiled        (2) |                         [ Parse to Grid ]  [ Clean w/ Ollama ]         |`  
`|                      +------------------------------------------------------------------------+`  
`| FOLDERS              | +--------------------+  +--------------------+  +--------------------+ |`  
`| > Standards      (6) | | Cm7        [<2/6>] |  | F7         [<1/5>] |  | Bbmaj7     [<3/6>] | |`  
`| > Originals      (3) | |  x 3 5 3 4 3       |  |  1 3 1 2 1 1       |  |  x 1 3 2 3 1       | |`  
`| > Practice       (3) | |  |--|--o--|--|     |  |  o--|--o--|--|     |  |  o--|--o--|--|     | |`  
`|                      | |  |--|--|--o--|     |  |  o--|--|--o--|     |  |  |--|--o--|--|     | |`  
`| TAGS (ALL / ANY)     | |  [Play] [VL Lock]  |  |  [Play] [VL Lock]  |  |  [Play] [VL Lock]  | |`  
`| [#jazz] [#gig-set]   | +--------------------+  +--------------------+  +--------------------+ |`  
`| [#drop-d]            | +--------------------+  +--------------------+  +--------------------+ |`  
`|                      | | Ebmaj7     [<2/6>] |  | Am7b5      [<1/4>] |  | D7b9       [<4/5>] | |`  
`| [+ New Folder]       | |  ...               |  |  ...               |  |  ...               | |`  
`|                      | +--------------------+  +--------------------+  +--------------------+ |`  
`+----------------------+------------------------------------------------------------------------+`  
`| TRANSPORT BAR: [|<] [ Play / Pause ] [Stop]  Count-In: [1 Bar v]  Loop: [A-B]  Groove: [Jazz] |`  
`+-----------------------------------------------------------------------------------------------+`

* **`Responsive Breakpoints:`**  
  * **`Desktop (>= 1200px):`** `Fixed collapsible sidebar (240px) + 3-column or 4-column CSS Grid (grid-template-columns: repeat(auto-fill, minmax(220px, 1fr))).`  
  * **`Tablet (768px - 1199px):`** `Slide-over sidebar drawer + 2-to-3-column chord grid.`  
  * **`Mobile / Narrow (< 768px):`** `Bottom sheet navigation + single/2-column compact chord cards with horizontal scroll for the transport bar.`

### 3.11.2 Svelte 5 Component Architecture

`src/`  
`├── App.svelte                          # Root shell, keyboard shortcuts, theme provider`  
`├── lib/`  
`│   ├── components/`  
`│   │   ├── layout/`  
`│   │   │   ├── AppShell.svelte         # Top bar + sidebar + canvas + transport slots`  
`│   │   │   ├── TopToolbar.svelte       # Search bar, tuning preset, BPM, view toggle, actions`  
`│   │   │   └── LibrarySidebar.svelte   # Smart views, shallow folders, tag chips (ALL/ANY)`  
`│   │   ├── parser/`  
`│   │   │   └── TranscriptParserDrawer.svelte  # Collapsible raw text/chord parser + Ollama toggle`  
`│   │   ├── workspace/`  
`│   │   │   ├── ProjectGridView.svelte  # Library browsing in responsive CSS Grid`  
`│   │   │   ├── ProjectListView.svelte  # Sortable table rows with inline quick-actions`  
`│   │   │   ├── ChordGridCanvas.svelte  # Active chart 3-col+ dynamic chord grid + drag reorder`  
`│   │   │   ├── ChordCard.svelte        # Chord symbol, voicing switcher, play button, VL lock`  
`│   │   │   ├── FretboardSvg.svelte     # Crisp SVG neck renderer (dots, barre, open/mute, scale)`  
`│   │   │   └── VoicingSwitcher.svelte  # Multi-voicing stepper (< 2/6 >) + position label`  
`│   │   ├── audio/`  
`│   │   │   └── AudioTransportBar.svelte # Play/Pause/Stop, Count-In, A-B loop, Groove presets`  
`│   │   └── modals/`  
`│   │       ├── ScaleOverlayPanel.svelte # Diatonic/mode/pentatonic overlay controls`  
`│   │       ├── TuningModal.svelte      # Alternate tuning presets & Shape/Re-label mode`  
`│   │       └── ImportExportModal.svelte # Structured JSON import/export & validation preview`  
`│   ├── stores/`  
`│   │   ├── libraryStore.svelte.ts      # Folder/tag/filter/viewMode/sort state ($state, $derived)`  
`│   │   ├── chartStore.svelte.ts        # Active chart sections, chords, voicings, undo/redo`  
`│   │   ├── audioStore.svelte.ts        # Web Audio engine state, BPM, playhead, loop region`  
`│   │   └── uiStore.svelte.ts           # Sidebar/drawer/modal open state, theme, toast queue`  
`│   ├── engine/`  
`│   │   ├── chordParser.ts              # Deterministic local chord/transcript tokenizer`  
`│   │   ├── voicingEngine.ts            # TS voicing generator & voice-leading fallback`  
`│   │   ├── audioSynth.ts               # Web Audio API Karplus-Strong / plucked-string synth`  
`│   │   └── storageAdapter.ts           # Dual adapter: IndexedDB (Web) | Tauri IPC (Desktop)`  
`│   └── types/`  
`│       └── schema.ts                   # Shared v1 JSON schema + ProjectMetadata types`  
`src-tauri/`  
`├── src/`  
`│   ├── main.rs                         # Tauri 2 app bootstrap & plugin registration`  
`│   ├── commands/`  
`│   │   ├── library.rs                  # load_library_index, save_chart, delete_chart`  
`│   │   ├── io.rs                       # export_json_dialog, import_json_dialog`  
`│   │   ├── theory.rs                   # Rust-accelerated voicing search & voice-leading pass`  
`│   │   └── ollama.rs                   # Optional local HTTP bridge to localhost port 11434`  
`│   └── state.rs                        # App data dir resolution & atomic file writes`  
`└── Cargo.toml`

### 3.11.3 State Management & Tauri 2 / Rust Bridge

* **`Svelte 5 Runes Pattern:`**  
  * `All domain stores live in .svelte.ts modules using $state for mutable state, $derived for filtered lists and voice-leading computations, and $effect for debounced persistence to IndexedDB or Tauri plugin-fs.`  
  * **`Zero Prop-Drilling for Playhead:`** `audioStore.svelte.ts exposes activeChordId and activeBeatIndex updated inside the requestAnimationFrame loop synced to AudioContext.currentTime, so only the active ChordCard re-renders on beat transitions.`  
* **`Dual-Runtime Persistence Adapter (storageAdapter.ts):`**  
  * `Detects window.__TAURI_INTERNALS__.`  
  * **`Web / PWA:`** `Reads and writes library index and chart JSON documents in IndexedDB (lucille_db); persists UI preferences in localStorage.`  
  * **`Desktop (Tauri 2):`** `Invokes Rust commands (load_library_index, save_chart, delete_chart) writing atomic JSON files under the OS app-data directory via tauri-plugin-fs.`  
* **`Optional Rust Compute & Local Ollama Bridge:`**  
  * `Large 32+ chord voice-leading optimizations can be offloaded to commands/theory.rs via invoke("compute_voicings", { chords, tuning }).`  
  * `Optional local AI cleanup calls commands/ollama.rs targeting local Ollama on port 11434 so CORS restrictions never block desktop users, with graceful silent fallback to the deterministic parser when Ollama is offline.`

### 3.11.4 Phased Implementation Plan

| `Phase` | `Milestone` | `Key Deliverables` | `Exit Criteria` |
| :---- | :---- | :---- | :---- |
| **`Phase 1: Core Web Shell`** | `Svelte 5 + Vite scaffold & UI layout` | `AppShell, TopToolbar, LibrarySidebar, ChordGridCanvas, FretboardSvg, dark/light themes, uiStore` | `Responsive 3-column+ grid renders mock charts smoothly across desktop/mobile breakpoints.` |
| **`Phase 2: Music Theory & Parser`** | `Deterministic chord engine` | `chordParser.ts, voicingEngine.ts, TranscriptParserDrawer, VoicingSwitcher, TuningModal (Shape & Re-label modes)` | `Pasting raw chord sheets parses to playable cards in < 50ms with multi-voicing switching and auto-voice leading.` |
| **`Phase 3: Audio & Organization`** | `Web Audio synth & library management` | `audioSynth.ts, AudioTransportBar (BPM, Tap Tempo, Count-In, A-B loop), libraryStore, ProjectGridView / ProjectListView, JSON import/export` | `Playback latency < 20ms; folders, tags, pinned/recent views, and search (< 16ms) persist cleanly in IndexedDB.` |
| **`Phase 4: Tauri 2 + Rust Backend`** | `Native desktop packaging` | `src-tauri bootstrap, commands/library.rs, commands/io.rs, commands/ollama.rs, native print-to-PDF, storageAdapter IPC switching` | `Desktop build compiles cleanly (< 15MB target), passes offline file I/O round-trips, and connects to local Ollama when running.` |
| **`Phase 5: Polish & QA`** | `Performance, accessibility & release` | `Keyboard navigation (ARIA labels, Ctrl+K), scale overlay integration, Rust voicing offload benchmark, PWA service worker` | `100% offline-ready PWA + Tauri desktop installers verified with zero console errors or network dependencies.` |

## 3.12 Beginner Onboarding Tour Architecture

### 3.12.1 State & Persistence (`src/lib/stores/onboardingStore.svelte.ts`)

* `Uses Svelte 5 Runes ($state, $derived) to manage active tour state: isActive, currentStepIndex, completed, and dismissedAt.`  
* `Persists completion flags in localStorage (lucille_onboarding_v1) so the tour never re-triggers unexpectedly across offline sessions, while versioning (v1) allows optional future tips to be introduced without resetting core completion.`  
* `Supports a non-destructive sample chart fixture (sample_beginner_chart.json) loaded into the workspace only when the user opts into the starter progression or has zero saved charts.`

### 3.12.2 Component Structure & Spotlight Overlay

* **`OnboardingOverlay.svelte:`** `Lightweight, zero-dependency SVG/CSS backdrop mask rendering a rounded cutout around the target element's getBoundingClientRect(), updated via ResizeObserver and window.scroll listeners.`  
* **`OnboardingTooltip.svelte:`** `Floating popover anchored to the target with automatic viewport collision flipping (top/bottom/left/right fallback) and centered modal fallback on narrow mobile screens (< 640px).`  
* **`Target Anchoring via data-tour Attributes:`** `UI components expose stable data-tour="..." selectors (e.g., data-tour="chord-search", data-tour="voicing-switcher", data-tour="parser-drawer", data-tour="transport-play", data-tour="locale-switcher", data-tour="theme-switcher") decoupled from CSS class names.`

### 3.12.3 Accessibility & Verification

* `Traps keyboard focus inside the active step tooltip, binds Escape to skip/close, ArrowRight/Enter to advance, and ArrowLeft to go back.`  
* `Announces step title and progress via an aria-live="polite" region and respects prefers-reduced-motion by disabling cutout transition animations.`  
* **`Acceptance Tests:`** `Verify first-run trigger with clean storage, full Back/Next/Skip navigation, persistence after reload, responsive repositioning at 375px / 768px / 1440px, and Help-menu replay without mutating user charts.`

## 3.13 Internationalization & Localization Architecture

### 3.13.1 i18n Runtime & Message Catalogs (`src/lib/i18n/`)

* `Uses a lightweight, zero-network i18n layer (e.g., svelte-i18n or paraglide-js compiled static bundles) with typed ICU-style message keys for pluralization and interpolation.`  
* `Bundles all active locale dictionaries (en.json, es.json, fr.json, de.json, ja.json, pt-BR.json) locally inside the Vite/Tauri build—zero runtime CDN fetches so offline startup remains instant.`  
* **`i18nStore.svelte.ts:`** `Exposes reactive $state for locale and notationSystem ('anglo' | 'solfege' | 'german'), persisting choices to localStorage (lucille_locale_prefs) and syncing document.documentElement.lang and dir (ltr/rtl).`

### 3.13.2 Theory-Engine Notation Adapter

* `Separates canonical internal storage from display formatting: @lucille/theory-engine and the v1 JSON schema always store chord symbols in standard English/Anglo notation (e.g., Cmaj7#11, Bb7alt).`  
* `A pure display mapper (formatNoteName(pitch, notationSystem)) transforms rendered chord labels, fretboard interval hints, and onboarding copy at the UI boundary without mutating project data or breaking import/export compatibility.`

### 3.13.3 CSS Logical Properties, Fonts & QA

* `All component stylesheets use CSS logical properties (margin-inline-start, padding-inline, inset-inline-end) to enable automatic RTL mirroring without duplicate stylesheets.`  
* `Print/PDF export templates inherit the active locale and notation system while relying on local system font stacks with CJK fallbacks.`  
* **`Build-Time & E2E Checks:`** `Automated CI script verifies 100% key parity across locale JSON files (falling back gracefully to en for missing keys) and tests UI truncation/overflow with pseudo-localization (+30% string expansion) plus German and Japanese sample charts.`

`---`

# PART 4: Blues Scales, Blues Harmony, Pentatonic Variations & Scale-to-Chord Mapping (PRD & TRD Addendum)

## 4.1 PRD Addendum — Product Goals & User-Facing Features

`Expand Lucille's offline-first music theory engine to support blues guitarists, rock/soul players, jazz improvisers, and educators alongside the existing Diatonic, Melodic Minor, and Barry Harris 6th-Diminished systems.`

### 4.1.1 Supported Blues Scale Systems

* **`Minor Blues (6-Note):`** `1 b3 4 b5 5 b7 (classic blues/rock/jazz-blues scale featuring the b5 blue note).`  
* **`Major Blues (6-Note):`** `1 2 b3 3 5 6 (country, soul, and major-blues vocabulary featuring the b3 blue note).`  
* **`Composite / Mixed Blues (9-Note Reference):`** `1 2 b3 3 4 b5 5 6 b7 (unified major + minor blues overlay showing target-note convergence on 1, 5, and chromatic passing tones).`  
* **`Dominant / Bebop Blues (7–8 Note):`** `1 2 b3 3 4 5 6 b7 / 1 2 3 4 5 6 b7 7 (for jazzy dominant 7th comping and linear improvisation over I7–IV7–V7).`  
* **`Blue-Note Highlighting:`** `Visually distinguishes blue notes (b3, b5, b7 over major/dominant chords) with a dedicated accent token on the fretboard SVG, separate from chord tones and root notes.`

### 4.1.2 Blues Harmony & Form Templates

* **`12-Bar Blues Form Recognition & Templates:`**  
  * **`Basic 12-Bar Blues:`** `I7 | I7 | I7 | I7 | IV7 | IV7 | I7 | I7 | V7 | IV7 | I7 | V7`  
  * **`Quick-Change 12-Bar Blues:`** `I7 | IV7 | I7 | I7 | ...`  
  * **`Jazz Blues (Standard):`** `I7 | IV7 | I7 | ii7–V7/IV | IV7 | #iv°7 | I7 | vi7 | ii7 | V7 | I7–vi7 | ii7–V7`  
  * **`Minor 12-Bar Blues:`** `i7 | i7 | i7 | i7 | iv7 | iv7 | i7 | i7 | bVI7 | V7 | i7 | V7`  
  * **`Bird Blues:`** `Chromatic descending ii–V chain targeting IV7 and returning to I7.`  
* **`Non-Functional Dominant Harmony Rules:`** `Recognizes I7, IV7, and V7 as primary structural anchors rather than flagging I7 and IV7 as secondary dominants when the chart is tagged with a Blues form context.`  
* **`Blues Turnarounds & Substitutions:`** `Supports 2-bar turnarounds (I7–vi7–ii7–V7, I7–bVI7–V7, chromatic descending dominant turnarounds), #iv°7 passing chords, and tritone substitutions (bII7 → I7).`  
* **`Comping & Voicing Presets:`** `Adds quick-filter chips for idiomatic blues voicings (7th/9th/13th grips, shell 3–7 voicings, Jimmy Reed / shuffle boogie patterns, and "Hendrix" 7#9 / 6/9 shapes).`

### 4.1.3 Pentatonic Variations & CAGED Box Mapping

* **`Core Pentatonic Variations (5-Note):`**  
  * **`Minor Pentatonic:`** `1 b3 4 5 b7`  
  * **`Major Pentatonic:`** `1 2 3 5 6`  
  * **`Dominant Pentatonic (Mixolydian Pentatonic):`** `1 2 3 5 b7`  
  * **`Suspended Pentatonic (Egyptian):`** `1 2 4 5 b7`  
  * **`Minor 6 Pentatonic (Dorian/Jazz Minor):`** `1 b3 4 5 6`  
  * **`Altered / Kumoi / Hirajoshi (Optional Color Presets):`** `1 2 b3 5 6 (Kumoi), 1 2 b3 5 b6 (Hirajoshi).`  
* **`5-Box Position Switcher:`** `Interactive fretboard position filter (Box 1 through Box 5 + All Neck) mapped dynamically to the active tuning, with root-note anchoring and CAGED shape labels.`  
* **`Major/Minor Pentatonic Switching:`** `One-click toggle to compare parallel Major vs. Minor Pentatonic over any chord in a blues progression (e.g., A Major Pentatonic on A7 → A Minor Pentatonic on D7).`

### 4.1.4 Scale-to-Chord Mapping Workflow

* **`Instant Ranked Suggestions:`** `Selecting any chord card displays a ranked chip strip grouped into Primary Fit, Blues / Pentatonic Option, Color / Jazz Mode, and Barry Harris Pairing.`  
* **`Color-Coded Fretboard Legend:`** `Distinguishes Root, Chord Tone, Pentatonic / Scale Tone, Blue Note, Avoid Note, and Barry Harris Tonic / Diminished roles.`  
* **`Per-Chord Override & Chart Sync:`** `Users can pin a specific scale or pentatonic box to any individual chord (scaleOverride), persisting in the chart JSON schema.`  
* **`Progression-Wide Switching:`** `Playback and visual overlays automatically update the active scale suggestion as the transport playhead moves across measures.`

`---`

## 4.2 TRD Addendum — Technical Architecture & Data Models

### 4.2.1 Custom Scale Registration (`@lucille/theory-engine`)

`Register blues and pentatonic variations in tonal.js via ScaleType.add(...) alongside the existing Barry Harris scales:`

* **`Minor Blues`** `(minor_blues): ["1P", "3m", "4P", "5d", "5P", "7m"]`  
* **`Major Blues`** `(major_blues): ["1P", "2M", "3m", "3M", "5P", "6M"]`  
* **`Composite Blues`** `(composite_blues): ["1P", "2M", "3m", "3M", "4P", "5d", "5P", "6M", "7m"]`  
* **`Dominant Pentatonic`** `(dom_pentatonic): ["1P", "2M", "3M", "5P", "7m"]`  
* **`Minor 6 Pentatonic`** `(min6_pentatonic): ["1P", "2M", "3m", "4P", "5P", "6M"] (5-note subset ["1P", "3m", "4P", "5P", "6M"])`  
* **`Suspended Pentatonic`** `(sus_pentatonic): ["1P", "2M", "4P", "5P", "7m"]`

### 4.2.2 TypeScript Interface Extensions

`export type ScaleFamily =`  
  `| "major_mode"`  
  `| "melodic_minor"`  
  `| "barry_harris"`  
  `| "blues"`  
  `| "pentatonic";`

`export type BluesFormTemplate =`  
  `| "basic_12_bar"`  
  `| "quick_change_12_bar"`  
  `| "jazz_blues"`  
  `| "minor_12_bar"`  
  `| "bird_blues";`

`export interface ScaleToChordMatch {`  
  `scale: ScaleDefinition;`  
  `root: string;`  
  `tier: "primary" | "blues_pentatonic" | "color_mode" | "barry_harris";`  
  `score: number;              // 0..100 weighted match score`  
  `chordToneCoverage: number;  // 0..1 ratio of chord tones present`  
  `blueNotes: string[];        // e.g. ["Eb", "Gb"] relative to root`  
  `avoidNotes: string[];`  
  `boxPosition?: 1 | 2 | 3 | 4 | 5;`  
`}`

### 4.2.3 Scale-to-Chord Scoring Algorithm

1. **`Parse Chord:`** `Extract pitch classes and quality via Chord.get(symbol).`  
2. **`Generate Candidates:`** `Evaluate registered scales across Diatonic, Melodic Minor, Barry Harris, Blues, and Pentatonic families.`  
3. **`Weighted Scoring (< 2 ms memoized):`**  
* `score = w1 * chordToneCoverage + w2 * guideToneMatch(3rd, 7th) + w3 * keySignatureFit + w4 * bluesContextBonus - w5 * avoidNotePenalty`  
1. **`Canonical Mapping Reference:`**  
* **`Maj7 / Maj6:`** `Ionian, Lydian, Major Pentatonic, Major Blues, BH Maj 6-Dim.`  
* **`Dom7 (Blues I7 / IV7 / V7):`** `Mixolydian, Dominant Pentatonic, Minor Blues (over I7/IV7 tension), Major Blues, Bebop Dominant.`  
* **`Dom7 (Altered / V7 → i):`** `Altered, Lydian Dominant (for bII7 sub), Half-Whole Diminished, BH Dom 7-Dim.`  
* **`Min7:`** `Dorian, Aeolian, Minor Pentatonic, Minor Blues, Minor 6 Pentatonic, BH Min 6-Dim.`  
* **`Min7b5 (Half-Dim):`** `Locrian #2, Locrian, Minor Blues (b5 alignment), BH Min 6-Dim (from b3).`  
* **`Dim7:`** `Whole-Half Diminished, BH 6-Dim Diminished degree mapping.`

### 4.2.4 Testing & Acceptance Criteria (Vitest)

* `Verify pitch-class output and enharmonic spelling across all 12 keys for all registered blues scales and pentatonic variations.`  
* `Assert 12-bar blues template recognition correctly identifies I7, IV7, and V7 as non-functional structural blues chords.`  
* `Validate 5-box pentatonic fret coordinate generation across Standard, E-flat, Drop D, and Open G tunings.`  
* `Benchmark scale-to-chord matcher to confirm < 2 ms per chord change (memoized) with 100% offline execution.`

`---`

# PART 5: Comprehensive Jazz Harmony Specifications (PRD & TRD Addendum)

## 5.1 PRD Addendum — Product Goals & User-Facing Features

`Expand Lucille's offline-first theory engine into a complete jazz harmony workbench alongside the existing Diatonic, Melodic Minor, Blues, and Barry Harris foundations. Users can inspect extended chord tensions, recognize and reharmonize ii–V–I cadences, apply deterministic chord substitutions, harmonize chords using Barry Harris 6th-diminished borrowing rules, and annotate modal interchange across any chart with zero network dependency.`

### 5.1.1 Extended Chords, Alterations & Tension Taxonomy

* **`Supported Extended & Altered Qualities:`**  
  * **`Major Family:`** `maj7, maj9, maj7#11, maj9#11, maj13, maj13#11, 6, 6/9, maj7#5.`  
  * **`Minor Family:`** `m6, m6/9, m7, m9, m11, m13, m(maj7), m(maj9).`  
  * **`Dominant Family:`** `7, 9, 11, 13, 7sus4, 9sus4, 13sus4, 7b9, 7#9, 7#11, 7b13, 7alt, 9#11, 13b9, 13#11, 7b5, 7#5.`  
  * **`Half-Diminished & Diminished Family:`** `m7b5 (ø7), m9b5, m11b5, dim7 (°7), dim(maj7).`  
* **`Available Tensions vs. Avoid Notes:`**  
  * `Flags diatonic tensions (9, 11, 13) vs. avoid notes (a minor 9th above a chord tone, e.g., natural 4 on Ionian maj7 or natural b6 on Aeolian m7) directly in chord cards and fretboard overlays.`  
  * `Supports Upper-Structure Triads (UST) over dominant 7th chords (e.g., UST II = D/C7 -> 9, #11, 13; UST bVI = Ab/C7 -> b13, R, #9; UST bII = Db/C7 -> b9, 11, b13; UST #IV = F#/C7 -> #11, b7, b9).`  
* **`Voicing Prioritization:`** `Displays shell/guide-tone anchors (3, 7) separately from upper color extensions (9, #11, 13) and optional omitted 5ths in rootless and Drop-2/Drop-3 grips.`

### 5.1.2 ii–V–I Progressions & Cadential Engine

* **`Core Cadence Templates Recognized & Highlighted:`**  
  * **`Major ii–V–I:`** `ii7 -> V7 -> IΔ7 (with optional extensions: ii9 -> V13 -> IΔ9).`  
  * **`Minor ii–V–i:`** `iiø7 -> V7b9 (or V7alt) -> i6 / im(maj7) / im7.`  
  * **`Backdoor ii–V:`** `iv7 -> bVII7 -> IΔ7 (borrowing from parallel minor / Mixolydian).`  
  * **`Turnarounds:`** `I–vi–ii–V, iii–vi–ii–V, I–VI7–ii7–V7, and bII7-substituted variants (iii–bIII7–ii–bII7–I).`  
  * **`Secondary & Extended Chains:`** `Tonicizing ii–V/x brackets pointing to any diatonic target (IV, V, vi, ii, iii), chromatic descending ii–V chains, and Coltrane Changes (major-third tonic cycles).`  
* **`Guide-Tone Resolution Brackets:`** `Draws visual bracket annotations on chord grids linking ii -> V -> I progressions and highlighting smooth 7th -> 3rd chromatic/diatonic voice-leading steps.`  
* **`One-Click Reharmonization Preview:`** `Lets users audition alternate cadential treatments (e.g., turning a static V7 into ii7–V7, adding a bII7 tritone sub, or substituting a minor iiø7–V7b9) via Web Audio before committing to the chart.`

### 5.1.3 Chord Substitution Rules & Reharmonization Workflow

* **`Tritone Substitution (subV7):`** `Replace any dominant 7th chord with the dominant 7th a tritone (6 semitones) away (sharing the exact same guide tones 3rd <-> b7th enharmonically, e.g., G7 <-> Db7).`  
* **`Diatonic Functional Substitution:`** `Swap chords sharing tonic (I, iii, vi), predominant (ii, IV), or dominant (V, vii°) function.`  
* **`Related ii–V Insertion:`** `Expand any standalone dominant chord (V7 or V7/x) into its related ii7–V7 (or iiø7–V7b9 for minor targets).`  
* **`Diminished Passing & Auxiliary Chords:`** `Insert chromatic passing #i°7, #ii°7, #iv°7, or #v°7 between diatonic roots a whole step apart, or common-tone °7 chords embellishing IΔ7 / V7.`  
* **`Backdoor & Minor Plagal Substitution:`** `Replace V7 -> I with bVII7 -> I or iv7 -> I.`  
* **`Coltrane / Major-Third Matrix Substitution:`** `Replace a 2-bar ii–V–I with symmetric major-third tonal centers (e.g., C -> Ab -> E -> C).`  
* **`Non-Destructive A/B Auditioning:`** `Clicking any chord card displays a Substitutions popover ranked by guide-tone preservation and functional compatibility, allowing side-by-side auditioning without mutating the original chart until accepted.`

### 5.1.4 Barry Harris 6th-Diminished Scales (Extended Specification)

`Builds on Part 2.2 and 2.4 with complete voicing, borrowing, and diminished-pivot rules:`

* **`Four 8-Note Scale Families:`**  
  * **`Major 6th-Diminished:`** `1 2 3 4 5 b6 6 7 (alternating I6 and vii°7).`  
  * **`Minor 6th-Diminished:`** `1 2 b3 4 5 b6 6 7 (alternating i6 and vii°7).`  
  * **`Dominant 7th-Diminished:`** `1 2 3 4 5 b6 b7 7 (alternating I7 and vii°7 / bvi°7).`  
  * **`Dominant 7b5-Diminished:`** `1 2 3 4 b5 b6 b7 7 (alternating I7b5 and diminished passing chords).`  
* **`Single-Note Borrowing Matrix (1-Note Borrow Rule):`**  
  * `Moving 1 note from the Diminished chord into the 6th chord (or vice versa) transforms tonic inversions into standard jazz 7th and extended chords:`  
    * `C6 + borrow D -> C6/9 / Dm7 colors; borrow F -> Fmaj7 / Dm9 rootless.`  
    * `Cm6 + borrow B -> Cm(maj7); borrow F -> Fm7.`  
    * `D°7 + borrow C -> C7/E or G7b9; lower any single note of a °7 chord by a half-step to generate the 4 related Dominant 7th chords (B°7 -> Bb7, Db7, E7, G7).`  
* **`String-Set & Voicing Generation:`**  
  * `Generates 4-Way Close, Drop-2, and Drop-3 shapes across guitar string sets (6-5-4-3, 5-4-3-2, 4-3-2-1) with automatic alternating Tonic/Diminished color-coding in FretboardSvg.`  
* **`Diminished Pivot & Resolution:`** `Highlights that any °7 degree in the 8-note scale can pivot enharmonically to its 3 inversions (every 3 frets / minor third), unlocking seamless modulation and passing-chord voice leading.`

### 5.1.5 Modal Interchange (Borrowed Chords)

* **`Supported Parallel Source Modes (Relative to Active Key Center):`**  
  * **`Aeolian (Natural Minor):`** `bIIIΔ7, iv7, v7, bVIΔ7, bVII7, iiø7.`  
  * **`Dorian:`** `IV7, ii7 (with major 6th), bVIIΔ7.`  
  * **`Phrygian:`** `bIIΔ7 (Neapolitan), bii7, bvii7.`  
  * **`Lydian:`** `II7, #ivø7, vii7.`  
  * **`Mixolydian:`** `v7, bVIIΔ7 / bVII7.`  
  * **`Harmonic & Melodic Minor:`** `iv(maj7), bVIΔ7#5, vii°7, #ivø7.`  
* **`Functional Annotation & Color Coding:`** `Displays a subtle source-mode pill (e.g., Borrowed: Aeolian, Borrowed: Phrygian) alongside the Roman numeral and harmonic function tag (T, SD, D).`  
* **`Common Jazz Modal Interchange Cadences:`**  
  * `iv7 -> bVII7 -> IΔ7 (Backdoor cadence)`  
  * `bVIΔ7 -> bVII7 -> IΔ7 (Aeolian cadence / "Mario" cadence)`  
  * `bIIΔ7 -> IΔ7 (Phrygian cadence)`  
  * `iiø7 -> V7b9 -> IΔ7 (Minor ii–V resolving to major tonic)`

`---`

## 5.2 TRD Addendum — Technical Architecture & Data Models

### 5.2.1 TypeScript Interfaces (`@lucille/theory-engine`)

`export type HarmonicFunction = "tonic" | "predominant" | "dominant" | "passing";`

`export type CadenceType =`  
  `| "major_ii_v_i"`  
  `| "minor_ii_v_i"`  
  `| "backdoor_ii_v"`  
  `| "secondary_ii_v"`  
  `| "turnaround_i_vi_ii_v"`  
  `| "turnaround_iii_vi_ii_v"`  
  `| "coltrane_cycle"`  
  `| "deceptive_resolution";`

`export type SubstitutionRule =`  
  `| "tritone_sub"`  
  `| "diatonic_function"`  
  `| "related_ii_v"`  
  `| "diminished_passing"`  
  `| "backdoor_sub"`  
  `| "minor_plagal"`  
  `| "coltrane_matrix"`  
  `| "barry_harris_borrow";`

`export interface TensionAnalysis {`  
  `chordTones: string[];          // R, 3, 5, 7`  
  `availableTensions: string[];   // e.g. ["9", "#11", "13"]`  
  `avoidNotes: string[];          // e.g. ["4"] (minor 9th clash)`  
  `upperStructureTriads: string[]; // e.g. ["D (UST II)", "Ab (UST bVI)"]`  
`}`

`export interface CadenceMatch {`  
  `type: CadenceType;`  
  `startIndex: number;`  
  `endIndex: number;`  
  `targetKey: string;`  
  `romanNumerals: string[];       // e.g. ["ii7", "V7", "IΔ7"]`  
  `guideToneChain: { from: string; to: string; intervalSemitones: number }[];`  
`}`

`export interface SubstitutionCandidate {`  
  `rule: SubstitutionRule;`  
  `originalSymbol: string;`  
  `suggestedSymbols: string[];    // 1 or more replacement chords`  
  `sharedGuideTones: string[];`  
  `voiceLeadingCost: number;`  
  `rationale: string;`  
`}`

`export interface ModalInterchangeTag {`  
  `romanNumeral: string;          // e.g. "bVIΔ7"`  
  `sourceMode: "aeolian" | "dorian" | "phrygian" | "lydian" | "mixolydian" | "harmonic_minor" | "melodic_minor";`  
  `function: HarmonicFunction;`  
`}`

### 5.2.2 Deterministic Engine Algorithms & Voice-Leading Integration

1. **`Extended Chord & UST Solver:`** `Parses chords via tonal.Chord.get(symbol), classifies intervals into chord tones vs. extensions (9/b9/#9, 11/#11, 13/b13), checks for 1 semitone (b9) clashes above chord tones to flag avoid notes, and matches embedded major/minor triads on upper extensions (9, 11, 13) to surface UST labels.`  
2. **`Sliding-Window Cadence Detector:`** `Scans parsed ParsedChordNode[] arrays using windows of length 2–4 to match exact interval deltas (e.g., +5 semitones root movement for ii -> V -> I, -1 semitone for subV7 -> I, +2 semitones for bVII7 -> I), emitting CadenceMatch spans for UI bracket rendering.`  
3. **`Substitution Generator:`** `Applies pure transformation functions per chord/cadence span, filtering candidates against guide-tone retention (3rd/7th) and scoring smoothness using the existing Viterbi DP cost function:`

`C(A, B) = w1 * |avgFret(A) - avgFret(B)| + w2 * maxJump(A, B) - w3 * commonToneCount(A, B) + w4 * stretchPenalty(B)`

1. **`Barry Harris Borrowing Engine:`** `Generates all 1-note borrow combinations between the active odd-degree tonic block and even-degree diminished block in the 8-note scale, deduplicating enharmonic equivalents and mapping each result to 4-way close, Drop-2, and Drop-3 guitar fret coordinates across the active tuning.`  
2. **`Modal Interchange Classifier:`** `Compares any non-diatonic chord's root and quality against the 7 parallel modes of theoryContext.keyCenter, returning the closest source mode ranked by common-tone overlap and standard jazz usage frequency.`

### 5.2.3 Structured JSON Schema Extension (Backward-Compatible)

`Optional fields inside sections[].chords[]:`

* `harmonicFunction?: "tonic" | "predominant" | "dominant" | "passing"`  
* `modalInterchange?: { sourceMode: string; romanNumeral: string }`  
* `appliedSubstitution?: { rule: SubstitutionRule; originalSymbol: string }`  
* `ustLabel?: string`

### 5.2.4 Performance Targets & Vitest Acceptance Criteria

* **`Performance:`** `Full harmonic analysis (extended tensions, cadences, substitutions, modal interchange) on a 32-bar jazz standard must complete in < 15 ms (memoized per chart mutation) with 100% offline execution.`  
* **`Unit Tests (Vitest):`**  
  * `Verify available tension vs. avoid-note classification across all major, minor, dominant, and half-diminished extended chords in 12 keys.`  
  * `Assert accurate detection of Major ii–V–I, Minor iiø7–V7b9–i, Backdoor ii–V, and subV7 tritone substitutions on standard progressions (e.g., Autumn Leaves, All The Things You Are, Giant Steps).`  
  * `Validate Barry Harris 1-note borrowing rules produce the expected 7th, m7b5, and 4-related dominant 7th chords from any diminished 7th degree.`  
  * `Confirm parallel modal interchange tagging accurately identifies iv7, bVIΔ7, bVII7, bIIΔ7, and IV7 source modes.`

  `---`

  # PART 5: Classical, Spanish, Bossa Nova & Pasodoble Music Theory Addendum (PRD & TRD)

  ## 5.1 PRD Addendum — Product Goals & User-Facing Features

  `Expand Lucille's offline-first music theory, voicing, and accompaniment engine to provide comprehensive, idiomatic support for classical guitarists, flamenco/Spanish players, Bossa Nova & Latin jazz musicians, and Pasodoble performers, complementing the existing Diatonic, Melodic Minor, Barry Harris 6th-Diminished, and Blues/Pentatonic systems.`

  ### 5.1.1 Flamenco, Spanish & Latin Modal Scales

* **`Phrygian Dominant (Spanish Phrygian / Hijaz):`** `1 b2 3 4 5 b6 b7 — The hallmark mode of flamenco, Andalusian cadences, and Spanish guitar (5th mode of Harmonic Minor).`  
* **`Flamenco Mode (Hijaz Kar / Double Harmonic Major):`** `1 b2 3 4 5 b6 7 — Features two augmented seconds (b2–3 and b6–7) for dramatic Spanish and Moorish color.`  
* **`Spanish 8-Note (Phrygian + Major 3rd Hybrid):`** `1 b2 b3 3 4 5 b6 b7 — Combines natural minor/Phrygian b3 with dominant 3 for authentic flamenco falsetas and rasgueado resolutions.`  
* **`Harmonic Minor:`** `1 2 b3 4 5 b6 7 — Foundational to classical minor-key cadences (i–iv–V7–i) and Baroque/Romantic repertoire.`  
* **`Lydian b7 (Lydian Dominant / Acoustic Scale):`** `1 2 3 #4 5 6 b7 — Essential for Bossa Nova and Brazilian jazz non-resolving dominant 7th chords (e.g., bII7, IV7, bVII7).`  
* **`Ionian & Lydian (Bossa Nova Tonic Colors):`** `Major 1 2 3 4 5 6 7 and Lydian 1 2 3 #4 5 6 7 for tonic maj7, maj9, 6/9, and maj7#11 sonorities.`  
* **`Dorian & Melodic Minor (Latin Jazz Minor):`** `1 2 b3 4 5 6 b7 and 1 2 b3 4 5 6 7 for tonic minor 6/9, minor-major 7, and iiø7–V7alt–i cadences.`  
* **`Aeolian & Natural Minor (Pasodoble / Classical):`** `1 2 b3 4 5 b6 b7 paired with Harmonic Minor V7 dominants.`

  ### 5.1.2 Harmonic Idioms & Cadence Templates

* **`Andalusian Cadence (Flamenco / Spanish):`** `i – bVII – bVI – V (e.g., Am – G – F – E7) and Phrygian tonic variant I – bII – bIII – bII – I (e.g., E – F – G – F – E).`  
* **`Flamenco Altered Tonic & Pedal-Tone Chords:`** `Support characteristic open-string Spanish grips (e.g., Fmaj7#11/E, G6/E, Am9/E, E7b9) where open bass and treble strings ring as sympathetic drones.`  
* **`Bossa Nova Harmonic Idioms:`**  
  * `Extended tonic and predominant voicings (maj9, 6/9, m9, m11, m6/9).`  
  * `Chromatic descending inner-voice clichés (Imaj7 – I6 – Imaj7 – I6 or i – i(maj7) – i7 – i6).`  
  * `Backdoor cadences (iv7 – bVII7 – Imaj7), tritone substitutions (ii7 – subV7 – Imaj7), and non-resolving secondary dominants (I7 – IV7 – II7 – V7).`  
* **`Pasodoble Harmonic Structure:`**  
  * `Crisp, march-driven functional harmony alternating between tonic minor (i) and dominant (V7) in the dramatic opening section, modulating to the parallel Major (I – IV – V7 – I) for the heroic trio/refrain.`  
  * `Secondary dominants (V7/iv, V7/V) and Neapolitan / Phrygian inflections (bII – V7 – i).`  
* **`Classical Counterpoint & Voice-Leading:`**  
  * `Functional tonal cadences (Authentic V7–I, Plagal IV–I, Half –V, Deceptive V–vi).`  
  * `First- and second-inversion bass-line motion (I6, I6/4 – V7 – I, vii°6 – I) and Circle-of-Fifths sequences.`

  ### 5.1.3 Nylon-String & Classical Voicing Idioms

* **`Open-String Drone & Campanella Voicings:`** `Prioritize shapes that leverage ringing open strings (E2, A2, D3, G3, B3, E4) alongside fretted upper voices to create bell-like overlapping sustain (campanella effect) idiomatic to nylon-string guitars.`  
* **`Classical & Bossa Nova Grip Presets:`**  
  * **`Root-Position & Inverted 4-Voice Close/Drop-2 Grips:`** `Balanced thumb-plus-fingers (p–i–m–a) string assignments with clean inner-voice separation.`  
  * **`Bossa Nova Compact Grips:`** `3- and 4-note voicings omitting the 5th where needed to preserve the 3rd, 7th, 9th, and 6th/13th (e.g., x-3-2-4-3-x Cmaj9, x-3-2-2-3-x C6/9).`  
  * **`Flamenco Rasgueado & Open-Chord Tension Shapes:`** `Idiomatic high-tension E, A, and D Phrygian positions incorporating open B and high E strings.`  
  * **`Drop D Repertoire Support:`** `Automatic recalculation of classical and Spanish voicings in Drop D (D2–A2–D3–G3–B3–E4) tuning, common in classical and Spanish repertoire.`  
* **`Right-Hand Fingerpicking (p–i–m–a) Annotations:`** `Optional fingering hints on chord cards and arpeggio playback presets for classical (p–i–m–a), Spanish/flamenco, and Bossa Nova comping patterns.`

  ### 5.1.4 Characteristic Time Signatures & Compás Engines

  `Extend the Dynamic Time Signature & Metric Engine (Section 3.9.2) with genre-authentic meters and accent cycles:`


| `Genre / Style` | `Time Signature / Compás` | `Metric Grouping & Accent Pattern` | `Typical Tempo (BPM)` |
| :---- | :---- | :---- | :---- |
| **`Pasodoble`** | `2/4 (duple march)` | `1 + 1 (Strong–weak; crisp march pulse)` | `104–126` |
| **`Bossa Nova`** | `2/4 or 4/4 (cut-time feel)` | `Syncopated E(5, 16) / 2-bar clave (3–2 or 2–3)` | `110–140` |
| **`Classical Waltz / Sarabande`** | `3/4` | `1 + 1 + 1 (Strong–weak–weak; beat-2 accent option for Sarabande)` | `60–140` |
| **`Flamenco Bulerías / Soleá`** | `12/8 (12-beat compás)` | `3 + 3 + 2 + 2 + 2 (accents on beats 3, 6, 8, 10, 12)` | `90–140 (Soleá) / 180–240 (Bulerías)` |
| **`Flamenco Sevillanas / Fandangos`** | `3/4 or 6/8` | `Alternating 6/8 / 3/4 hemiola feel` | `110–160` |
| **`Flamenco Rumba / Tangos`** | `4/4` | `Strong beats 2, 3, 4 with subtle beat-1 anticipation` | `95–130` |

  `---`

  ## 5.2 TRD Addendum — Technical Architecture & Data Models

  ### 5.2.1 Custom Scale Registration (`@lucille/theory-engine`)

  `Register flamenco, Spanish, classical, and Latin scales in tonal.js via ScaleType.add(...) alongside the existing Barry Harris and Blues definitions:`

* **`Phrygian Dominant`** `(phrygian_dominant): ["1P", "2m", "3M", "4P", "5P", "6m", "7m"]`  
* **`Flamenco Mode / Double Harmonic Major`** `(double_harmonic_major): ["1P", "2m", "3M", "4P", "5P", "6m", "7M"]`  
* **`Spanish 8-Note (Phrygian Hybrid)`** `(spanish_8_note): ["1P", "2m", "3m", "3M", "4P", "5P", "6m", "7m"]`  
* **`Harmonic Minor`** `(harmonic_minor): ["1P", "2M", "3m", "4P", "5P", "6m", "7M"]`  
* **`Lydian Dominant (Bossa/Latin)`** `(lydian_dominant): ["1P", "2M", "3M", "4A", "5P", "6M", "7m"]`

  ### 5.2.2 TypeScript Interface Extensions

  `export type ScaleFamily =`  
    `| "major_mode"`  
    `| "melodic_minor"`  
    `| "barry_harris"`  
    `| "blues"`  
    `| "pentatonic"`  
    `| "flamenco_spanish"`  
    `| "classical_minor"`  
    `| "latin_jazz";`  
    
  `export type GenreStyleContext =`  
    `| "jazz"`  
    `| "blues"`  
    `| "classical"`  
    `| "flamenco_spanish"`  
    `| "bossa_nova"`  
    `| "pasodoble";`  
    
  `export interface CompasDefinition {`  
    `id: string;                 // e.g. "bulerias_12", "pasodoble_2_4", "bossa_clave"`  
    `name: string;`  
    `numerator: number;          // e.g. 2, 3, 4, 6, 12`  
    `denominator: number;        // e.g. 4, 8, 16`  
    `grouping: number[];         // e.g. [3, 3, 2, 2, 2] for 12-beat flamenco compas`  
    `accentBeats: number[];      // 1-indexed accented beats (e.g. [3, 6, 8, 10, 12])`  
    `defaultBpmRange: [number, number];`  
  `}`  
    
  `export interface NylonVoicingMetadata {`  
    `isCampanella: boolean;      // Uses ringing open strings alongside fretted upper voices`  
    `openDroneStrings: number[]; // String indices (1..6) ringing as sympathetic drones`  
    `rightHandPattern?: string;  // e.g. "p-i-m-a", "p-a-m-i", "bossa-pinch", "rasgueado"`  
    `idiomTag?: "classical" | "flamenco" | "bossa_nova" | "pasodoble";`  
  `}`

  ### 5.2.3 Voicing Solver, Accompaniment & Web Audio Updates

* **`Open-String Drone Scoring:`** `Extend the alternate-tuning voicing constraint solver (Section 3.2.C) with an optional preferOpenDrones weight when styleContext is "classical" or "flamenco_spanish", rewarding playable chord shapes that incorporate ringing open strings matching the chord or pedal bass.`  
* **`Genre-Specific Arpeggio & Comping Presets:`** `Add built-in Web Audio scheduler patterns to AudioTransportBar (Section 3.9.3):`  
  * *`Bossa Nova Syncopated:`* `Thumb plays alternating root/5th on beats 1 and 3 (or 1 and 2 in 2/4); fingers pinch upper chord voices using E(5, 16) syncopation.`  
  * *`Pasodoble March:`* `Crisp bass-chord (oom-pah) alternation in 2/4 with strong downbeat velocity weighting and shorter choke decay on beat 2.`  
  * *`Flamenco Compás:`* `12-beat accent map (3, 6, 8, 10, 12) with rasgueado-style rapid strum spread (10–18 ms per string) on accented beats.`  
  * *`Classical p–i–m–a:`* `Balanced nylon-string timbre preset (softer attack, warmer low-pass filter cutoff) for broken-chord etudes and Sarabande/Waltz accompaniments.`  
* **`Progression Template Matcher:`** `Extend the Roman numeral / cadence engine (Section 3.7.2) to recognize Andalusian cadence (i–bVII–bVI–V7), Bossa ii–V–I / backdoor, and Pasodoble minor-to-parallel-major modulations.`

  ### 5.2.4 Testing & Acceptance Criteria (Vitest)

* `Verify exact pitch-class output and enharmonic spelling across all 12 keys for Phrygian Dominant, Double Harmonic Major (Flamenco), Spanish 8-Note, and Harmonic Minor.`  
* `Validate CompasDefinition accent beat mapping for 2/4 Pasodoble, 12/8 Flamenco (beats 3, 6, 8, 10, 12), 3/4 Waltz/Sevillanas, and E(5, 16) Bossa Nova patterns.`  
* `Assert the voicing solver identifies open-string drone and campanella shapes in Standard and Drop D tunings when preferOpenDrones: true.`  
* `Confirm offline Web Audio playback transitions cleanly between 2/4, 3/4, 4/4, 6/8, and 12/8 without audio-clock drift.`

`---`

# PART 6: Song Lookup & On-the-Fly Chord Chart Generation Workflow (PRD & TRD Addendum)

## 6.1 PRD Addendum — Product Goals & User-Facing Features

`Expand Lucille's core workflow with an offline-first Song Lookup & On-the-Fly Chord Chart Generation pipeline so guitarists, songwriters, jazz players, and educators can search standard song progressions by title (or artist/style/form) and instantly render them into fully editable, playable voicing charts without leaving the app or relying on cloud services.`

### 6.1.1 Song & Standard Progression Search (FR-13)

* **`Unified Search Entry Point:`** `Extend the Global Search Bar (/ or Cmd/Ctrl+K) with a segmented scope toggle or prefix (Chords, Library, Songs) so users can look up individual chords, saved charts, or built-in standard progressions from one keyboard-first input.`  
* **`Fuzzy Search & Metadata Filtering:`** `Search instantly (< 16 ms) by song title, composer/artist, genre/style (e.g., Jazz Standard, Bossa Nova, 12-Bar Blues, Rhythm Changes, Pop/Folk, Classic Rock), original/standard key, time signature, or harmonic form.`  
* **`Live Preview Card:`** `Highlighting a search result displays a compact preview containing title, composer, form structure (e.g., AABA — 32 bars), default key, tempo, chord progression summary, and tags before generating the chart.`

### 6.1.2 On-the-Fly Chord Chart Generation Workflow

* **`One-Click / Enter-to-Generate:`** `Selecting a song result immediately compiles its canonical progression into a new editable Lucille chart project in the active 3-column+ responsive grid (ChordGridCanvas), without mutating existing saved charts.`  
* **`Pre-Generation Options (Optional Quick Drawer):`**  
  * **`Target Key / Transposition:`** `Generate directly in the song's standard key or transpose to any of the 12 keys on the fly.`  
  * **`Active Tuning & Mode:`** `Automatically apply the user's active tuning preset (Standard, E-flat, Drop D, Open G, etc.) using either Shape Transposition or Keep Shapes (Re-label).`  
  * **`Default Voicing Position:`** `Choose Open / Low, Mid Neck (Frets 3–7), Upper Neck (Frets 7–12), or Auto Voice-Lead so the initial rendered chart is immediately playable in the preferred fretboard zone.`  
* **`Section & Form Preservation:`** `Generated charts preserve structured section dividers ([A], [A'], [B / Bridge], [Verse], [Chorus], [Turnaround]), barlines, repeat markers, and beat counts.`  
* **`Fallback for Unlisted Songs:`** `If no local progression matches the search query, offer a one-click handoff to the Transcript / Text Parser Drawer (FR-2) or optional local Ollama cleanup so the user can paste a chord sheet and generate the chart immediately.`

### 6.1.3 Post-Generation Editing & Voicing Customization

* **`Fully Editable Output:`** `Once rendered, generated charts behave identically to user-authored charts—users can switch voicings per card (< 1 / N >), pin/lock voicings against auto-voice leading, drag-and-drop to reorder chords, insert/delete measures, annotate lyrics or rehearsal notes, and toggle scale/Barry Harris overlays.`  
* **`Save to Library:`** `Generated charts start as an unsaved working draft with a single-click Save to Library action (persisting into IndexedDB or Tauri plugin-fs with automatic folder/tag assignment, e.g., Standards, #jazz).`  
* **`Instant Audition & Export:`** `Supports immediate Web Audio playback (Section 3.9), Roman numeral analysis (Section 3.7.1), and clip-free PNG/PDF printing (FR-8).`

`---`

## 6.2 TRD Addendum — Technical Architecture & Data Models

### 6.2.1 Offline Song Progression Catalog (`src/lib/data/songCatalog/`)

* **`Zero-Network Bundled Dataset:`** `Ship a curated, structured, lightweight JSON/TypeScript catalog of standard harmonic progressions (public-domain folk/blues forms, classic jazz standard chord changes, rhythm changes, bossa nova standards, and common pop/rock progressions) indexed locally inside the Vite/Tauri bundle.`  
* **`Optional User-Extensible Packs:`** `Support importing community or personal .lucille-pack.json progression catalogs into IndexedDB / OS app-data directory so users can expand their searchable songbook offline.`  
* **`Intellectual Property Safety:`** `Store chord progressions, harmonic forms, tempo, key, and metadata only—never copyrighted lyrics or full sheet-music engravings.`

### 6.2.2 Search Index & Chart Generator Engine (`src/lib/engine/`)

* **`songSearch.ts:`** `Builds an in-memory inverted/fuzzy index at startup over normalized title, aliases[], artist, style, tags[], and form fields. Target lookup latency: < 16 ms on 1,000+ entries.`  
* **`chartGenerator.ts:`** `Deterministic pipeline that transforms a SongProgressionRecord into a valid v1 ChartProject (Section 3.4):`  
1. **`Parse & Normalize:`** `Tokenize section chord strings through chordParser.ts and tonal to produce canonical ParsedChordNode objects.`  
2. **`Transpose (Optional):`** `Shift all chord roots and slash bass notes by the requested semitone delta while preserving key-consistent enharmonic spelling.`  
3. **`Solve Voicings:`** `Query voicingEngine.ts for the active tuning and position mode, running the Viterbi / DP voice-leading pass when voiceLeadingMode === "auto".`  
4. **`Attach Theory Context:`** `Populate theoryContext.keyCenter, default scale family, and optional Roman numeral annotations.`  
5. **`Emit Editable Project:`** `Output a schema-validated ChartProject with generated UUIDs and isDraft: true metadata flag into chartStore.svelte.ts.`

### 6.2.3 TypeScript Interfaces (`src/lib/types/songCatalog.ts`)

`export type SongStyle =`  
  `| "jazz_standard"`  
  `| "blues"`  
  `| "bossa_nova"`  
  `| "rhythm_changes"`  
  `| "pop_rock"`  
  `| "folk"`  
  `| "modal";`

`export interface SongSectionTemplate {`  
  `id: string;`  
  `label: string;              // e.g. "A Section", "Bridge"`  
  `bars: number;`  
  `progression: string;        // e.g. "| Cm7 | F7 | Bbmaj7 | Ebmaj7 |"`  
  `timeSignature?: string;     // optional per-section override`  
`}`

`export interface SongProgressionRecord {`  
  `id: string;`  
  `title: string;`  
  `aliases?: string[];`  
  `artist?: string;`  
  `style: SongStyle;`  
  `defaultKey: string;         // e.g. "Gm", "Bb", "C"`  
  `defaultBpm?: number;`  
  `timeSignature: string;      // e.g. "4/4", "3/4"`  
  `form?: string;              // e.g. "AABA", "12-bar blues"`  
  `tags: string[];`  
  `sections: SongSectionTemplate[];`  
`}`

`export interface GenerateChartOptions {`  
  `targetKey?: string;`  
  `tuningPreset: string;`  
  `tuning: string[];`  
  `voiceLeadingMode: "open" | "mid" | "upper" | "auto";`  
  `includeRomanNumerals?: boolean;`  
`}`

### 6.2.4 Svelte 5 Component & Store Integration

* **`SongLookupModal.svelte / Unified Search Dropdown:`** `Integrates with TopToolbar.svelte search input, displaying ranked song matches with key/form badges and quick-generate controls (target key selector, voicing position selector, and Generate Chart button).`  
* **`chartStore.svelte.ts:`** `Adds generateFromSong(record: SongProgressionRecord, opts: GenerateChartOptions) action that pushes the previous chart onto the undo stack, hydrates the new editable grid, and focuses the first chord card for immediate auditioning.`  
* **`Verification & Acceptance Tests (Vitest):`**  
  * `Confirm fuzzy song lookup returns ranked matches in < 16 ms with zero network requests.`  
  * `Assert that generating a chart across all 12 transposed keys and alternate tunings produces valid, non-empty voicing arrays with zero top-fret clipping.`  
  * `Verify full round-trip compatibility: generated chart → user voicing edit + lock → Save to Library → JSON export/import preserves all modifications.`

  `---`

  # PART 7: Clean UI/UX Principles, Spatial Organization & Distraction-Free Workspace (PRD & TRD Addendum)

  ## 7.1 PRD Addendum — Clean UI/UX Design Principles & User Experience Goals

  `Ensure Lucille feels calm, tactile, and musician-first despite its deep music theory, audio, and multi-view capabilities. The interface prioritizes musical readability over visual density so players can focus on chords, staff notation, and TAB without cognitive overload.`

  ### 7.1.1 Progressive Disclosure

* **`Core-First Default View:`** `Present only essential day-one controls on load—active chart title, key/tempo badges, chord cards (or active staff/TAB view), voicing switcher, and play/pause transport.`  
* **`On-Demand Advanced Panels:`** `Defer power-user tools behind lightweight, collapsible triggers:`  
  * **`Transcript / Text Parser & Local Ollama Cleanup:`** `Collapsed drawer opened only when pasting or cleaning raw charts.`  
  * **`Harmony & Theory Inspector:`** `Slide-over panel/drawer housing Barry Harris 6th-diminished tables, Roman numeral breakdowns, avoid-note toggles, upper-structure triads, and Euclidean rhythm controls.`  
  * **`Tuner Calibration & DSP Settings:`** `Primary tuner view shows note name, needle/strobe, and string buttons; input gain, noise-floor calibration, and A4 reference pitch live inside an expandable Settings disclosure.`  
  * **`Humanization & Multi-Track Mixer:`** `Transport bar exposes Play/Pause, Stop, BPM, and Loop; per-track Mute/Solo/Pan and micro-timing sliders expand in a popover.`  
* **`Contextual Card Controls:`** `Chord card secondary actions (pin/lock voicing, duplicate, delete, scale override) appear on hover, focus-within, or via a compact ⋯ menu rather than cluttering every card face at rest.`

  ### 7.1.2 Spatial Organization & Functional Zoning

* **`Predictable 4-Zone Shell:`** `Organize the viewport into distinct, non-overlapping regions with generous whitespace:`  
1. **`Slim Top Utility Bar:`** `Chart title, compact global search trigger (Cmd/Ctrl+K), view mode switcher (Chords | Staff | TAB | 3-in-1), and quick Focus/Settings icons.`  
2. **`Collapsible Left Library Rail:`** `Folders, smart views, and tags; defaults to collapsed during active practice or on viewports < 1200px.`  
3. **`Primary Musical Canvas:`** `Uncluttered central workspace with generous padding (24–32px desktop gutters) and section-level breathing room separating [Verse], [Chorus], and [Bridge] groups.`  
4. **`Minimal Bottom Transport Bar:`** `Fixed low-profile strip anchored to the viewport bottom with a single-row playback cluster and no competing visual banners.`  
* **`Consistent 4px/8px Spacing Rhythm:`** `Use a strict spatial grid so chord diagrams, staff lines, and TAB rows align visually across split panes and screen sizes.`  
* **`Clean Section Grouping:`** `Use subtle typographic headers and spacing—not heavy nested boxes—to separate musical sections and song metadata.`

  ### 7.1.3 Distraction-Free Chord / Staff / TAB Workspace (Focus Mode)

* **`Dedicated Focus / Zen Mode:`** `One-click toggle (and keyboard shortcut, e.g., F or Cmd/Ctrl+Shift+F) that collapses the Library Sidebar, hides search inputs, secondary toolbars, parser drawers, and non-essential badges so chords, standard staff notation, and multi-string TAB fill the maximum viewport.`  
* **`Minimal Floating Exit & Transport:`** `While in Focus Mode, only a translucent corner exit pill, subtle view switcher (Chords | Staff | TAB | 3-in-1), and ultra-compact playhead/BPM control remain visible (auto-dimming when idle during playback).`  
* **`Clean Multi-View Pairing:`** `In the combined 3-in-1 View, stack or split Chord Cards, Staff Notation, and TAB with hairline dividers and synchronized horizontal scrolling—zero redundant chrome between panels.`  
* **`Stage & Gig Readability:`** `High-contrast canvas surfaces (especially Midnight Stage / OLED and Warm Paper / Sepia themes) ensure chords, fingerings, and notation remain legible from music-stand distance.`

  ### 7.1.4 Visual Hierarchy & Information Restraint

* **`Typography Scale:`** `Establish unmistakable scanning order on every card and score:`  
1. **`Primary:`** `Large, high-weight chord symbol (e.g., Cmaj7#11) and crisp fretboard/staff glyphs.`  
2. **`Secondary:`** `Section labels, Roman numerals (when enabled), and active voicing index (2 / 6).`  
3. **`Tertiary:`** `Muted metadata (fret span hints, key/BPM badges, keyboard shortcut caps).`  
* **`Semantic Color Discipline:`** `Reserve saturated color strictly for musical meaning—Active Playhead, Root Notes, Guide Tones (3rd/7th), Blue Notes, Avoid Notes, and Barry Harris Tonic vs. Diminished roles. All surrounding UI chrome uses neutral monochrome surfaces and hairline borders.`  
* **`Low-Noise Elevation & Borders:`** `Prefer subtle surface tonal shifts and 1px low-contrast dividers over heavy drop shadows or stacked rounded borders, preventing "box-soup" in dense 4-to-6-column chord grids.`  
  `---`

  ## 7.2 TRD Addendum — Clean UI/UX Architecture, Design Tokens & Implementation

  ### 7.2.1 Design Token System (`src/lib/styles/tokens.css`)

* **`Spacing Scale:`** `CSS custom properties on a 4px base unit (--space-1: 4px, --space-2: 8px, --space-3: 12px, --space-4: 16px, --space-6: 24px, --space-8: 32px).`  
* **`Typography Scale:`** `Modular fluid scale (--text-chord: clamp(1.25rem, 1.5vw, 1.75rem), --text-section: 0.95rem, --text-meta: 0.75rem) paired with font-variant-numeric: tabular-nums for BPM, frets, and voicing counters.`  
* **`Surface & Border Hierarchy:`** `Semantic tokens (--surface-canvas, --surface-panel, --surface-elevated, --border-subtle, --text-primary, --text-muted) mapped cleanly across Light, Dark, Warm Paper, High Contrast, and Midnight Stage themes.`  
* **`Semantic Musical Tokens:`** `Dedicated variables (--color-root, --color-guide-tone, --color-blue-note, --color-avoid-note, --color-bh-tonic, --color-bh-dim, --color-playhead) inherited identically by HTML UI chrome, FretboardSvg, StaffNotationRenderer, and TablatureRenderer.`

  ### 7.2.2 UI State & Progressive Disclosure Store (`src/lib/stores/uiStore.svelte.ts`)

* `Extend uiStore.svelte.ts with reactive Svelte 5 $state fields persisted to localStorage (lucille_ui_prefs_v1):`  
  * `focusMode: boolean — Toggles distraction-free Chord/Staff/TAB workspace.`  
  * `sidebarOpen: boolean — Collapsible left library rail state.`  
  * `inspectorTab: "none" | "theory" | "parser" | "mixer" | "tuner" — Enforces single active drawer so side panels never stack or crush the musical canvas.`  
  * `cardDensity: "comfortable" | "compact" — Adjusts internal card padding and metadata visibility.`  
  * `showRomanNumerals: boolean / showSecondaryBadges: boolean — Opt-in annotations hidden by default for uncluttered charts.`

  ### 7.2.3 Component & Focus Mode Architecture

* **`AppShell.svelte:`** `CSS Grid layout transitioning smoothly between Standard Mode and Focus Mode (data-focus="true"), collapsing non-essential grid tracks via logical properties without unmounting the Web Audio engine or breaking playhead sync.`  
* **`ChordCard.svelte:`** `Renders progressive-disclosure action trays revealed via :hover / :focus-within (and tap-to-toggle on touch devices), maintaining zero layout shift (position: absolute or reserved minimal slot) when actions appear.`  
* **`MultiViewContainer.svelte:`** `Coordinates single-view (Chords, Staff, TAB) and combined 3-in-1 View panels inside Focus Mode with hairline dividers, shared horizontal scroll sync, and prefers-reduced-motion compliant transitions.`  
* **`IdleChromeDimmer (Optional Utility):`** `Gently reduces opacity of floating Focus Mode corner controls after 3 seconds of pointer inactivity during active playback, restoring full opacity immediately on pointer move, tap, or keypress.`

  ### 7.2.4 Verification & Acceptance Criteria

* **`Visual & Layout Audits:`** `Verify zero nested-panel clutter, consistent 4px/8px spacing alignment, and readable Chord/Staff/TAB hierarchy at 375px, 768px, 1280px, and 1920px viewports.`  
* **`Focus Mode Tests (Vitest / E2E):`** `Confirm Cmd/Ctrl+Shift+F and Escape toggle Focus Mode cleanly, preserve active playback and playhead position, and keep >= 85% of desktop viewport height dedicated to musical content.`  
* **`Accessibility & Contrast:`** `Validate WCAG AA (>= 4.5:1) contrast for primary/muted text across all themes (WCAG AAA in High Contrast theme), keyboard access to all progressively disclosed drawers and hover actions, and full prefers-reduced-motion compliance.`

`---`

# PART 6: Multi-Tab Workspace Architecture (PRD & TRD Addendum)

## 6.1 PRD Addendum — Product Goals & User-Facing Features

`Enable songwriters, gigging musicians, session guitarists, and educators to open, compare, edit, and switch between multiple independent song charts or arrangements simultaneously inside Lucille without losing context, scroll position, view configuration, or undo history.`

### FR-14: Multi-Tab Workspace Architecture

* **`Simultaneous Independent Charts & Arrangements:`** `Users can open any number of distinct song charts, alternate arrangements of the same song, or blank Untitled scratchpads concurrently in separate workspace tabs.`  
* **`Tab Bar UX & Management:`**  
  * `Persistent horizontal tab strip positioned directly below the top toolbar (with horizontal scroll and overflow menu when many tabs are open).`  
  * `Supports New Tab (+), Switch Tab, Close Tab (x), Close Other Tabs, Close Tabs to the Right, Duplicate Tab (for A/B arrangement comparisons), Pin Tab (compact locked tab preventing accidental closure), and Drag-and-Drop Reordering.`  
  * `Displays each tab's chart title, optional miniature badge for key/tuning, and an unsaved/dirty indicator dot when local modifications have not yet been committed to the library file.`  
* **`Per-Tab Independent State Isolation:`** `Each tab maintains its own isolated context:`  
  * `Active chart data (ChartProject), undo/redo history stack, and dirty state.`  
  * `Selected view mode (Chord Chart, Staff Notation, Tablature, or Combined 3-in-1 View) and layout splitter ratios.`  
  * `Active scale/theory overlay settings, tuning preset override, and grid column density.`  
  * `Scroll position, selected chord/measure cursor, and A-B loop region.`  
* **`Keyboard-First Navigation:`**  
  * `Cmd/Ctrl + T: Open new blank chart tab.`  
  * `Cmd/Ctrl + W: Close active tab (with non-blocking confirmation prompt only if unsaved changes cannot be auto-saved).`  
  * `Cmd/Ctrl + Tab / Cmd/Ctrl + Shift + Tab: Cycle forward/backward through open tabs.`  
  * `Cmd/Ctrl + 1..9: Jump directly to tab by index.`  
* **`Offline Session Persistence & Crash Recovery:`**  
  * `Open tabs, tab order, pinned status, active tab ID, and per-tab UI state persist automatically across browser reloads and desktop app restarts.`  
  * `Unsaved edits in scratchpad or modified charts are auto-saved as local recovery snapshots every few seconds so work is never lost on unexpected shutdown.`

## 6.2 TRD Addendum — Technical Architecture & Data Models

### 6.2.1 Module Breakdown: Multi-Tab Workspace Engine (`src/lib/workspace/`)

* **`workspaceTabsStore.svelte.ts:`** `Reactive Svelte 5 Runes store ($state, $derived, $effect) acting as the source of truth for tabs[], activeTabId, and tab lifecycle actions (openTab, closeTab, reorderTabs, duplicateTab, pinTab, setActiveTab).`  
* **`TabBar.svelte:`** `Accessible ARIA role='tablist' component with keyboard roving tabindex, drag-and-drop reordering, middle-click to close, context menu, and dirty-state indicators.`  
* **`TabViewportManager.svelte:`** `Hosts the active tab's MultiViewContainer and manages component/DOM lifecycle—keeping the active tab mounted while serializing inactive tabs' scroll positions and layout state to avoid unnecessary re-renders and memory bloat.`  
* **`sessionPersistence.ts:`** `Debounced persistence bridge saving the WorkspaceTabsSnapshot to localStorage / IndexedDB (web/PWA) or atomic JSON via Tauri plugin-fs (desktop).`

### 6.2.2 Core TypeScript Interfaces

`export type TabViewMode = 'chords' | 'staff' | 'tab' | 'combined_3in1';`

`export interface TabSessionState {`  
  `viewMode: TabViewMode;`  
  `splitRatios: number[];           // e.g. [0.4, 0.3, 0.3] for 3-in-1 view`  
  `gridColumns: number;             // 1..6 responsive density override`  
  `scrollTop: number;`  
  `selectedSectionId: string | null;`  
  `selectedChordId: string | null;`  
  `loopRegion: { startBar: number; endBar: number } | null;`  
  `showScaleOverlay: boolean;`  
  `tuningOverride: string | null;`  
`}`

`export interface WorkspaceTab {`  
  `tabId: string;                   // UUID per open tab instance`  
  `chartId: string | null;          // Linked library chart ID, or null for unsaved scratchpad`  
  `title: string;`  
  `isDirty: boolean;`  
  `isPinned: boolean;`  
  `lastActiveAt: string;            // ISO 8601 timestamp`  
  `sessionState: TabSessionState;`  
`}`

`export interface WorkspaceTabsSnapshot {`  
  `schemaVersion: '1.0.0';`  
  `activeTabId: string | null;`  
  `tabOrder: string[];`  
  `tabs: WorkspaceTab[];`  
  `updatedAt: string;`  
`}`

### 6.2.3 Playback Isolation, Performance & Memory Guardrails

* **`Audio & Playhead Isolation:`** `A single shared AudioContext serves the app, while audioStore.svelte.ts binds active playback to a specific playingTabId. Switching to another tab allows either Background Audition (playback continues safely without corrupting the newly viewed tab's cursor) or Pause on Switch (user preference).`  
* **`Lazy Hydration for Inactive Tabs:`** `Only the active tab's full voicing matrix, fretboard SVG DOM, and VexFlow/staff notation nodes remain actively rendered. Inactive tabs store compact serialized state and re-hydrate synchronously (< 16 ms target) on activation.`  
* **`Undo/Redo Stack Scoping:`** `Each tabId owns a bounded command history stack (default max 100 entries) so undo/redo never leaks edits across tabs.`  
* **`Duplicate Tab Handling:`** `Opening an already-open chartId focuses its existing tab by default; choosing Duplicate Tab clones the chart into a new tabId with chartId: null and ' (Copy)' title suffix.`

### 6.2.4 Testing & Acceptance Criteria (Vitest)

* `Verify opening, switching, reordering, duplicating, pinning, and closing tabs preserves independent sessionState, undo/redo history, and dirty flags per tab.`  
* `Confirm WorkspaceTabsSnapshot round-trips cleanly through localStorage / IndexedDB (web) and Tauri plugin-fs (desktop) across simulated reloads.`  
* `Verify tab switching latency stays < 16 ms for charts with 32+ chords and that background playback does not update the visual playhead of an inactive tab.`