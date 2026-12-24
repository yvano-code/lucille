<script lang="ts">
  import { guitarSynth } from '../../engine/audioSynth';
  import {
    analyzeRomanNumeral,
    generateEuclideanPattern,
    generateSubstitutions,
    generateWalkingBassline,
    type WalkingApproachStyle
  } from '../../engine/harmonyAnalyzer';
  import {
    SCALE_CATALOG,
    type ArpeggioFretPosition,
    type ArpeggioTypeId,
    type BarryHarrisVariant,
    type BoxPositionFilter,
    type FretPosition
  } from '../../engine/theoryEngine';
  import { audioStore } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { theoryStore } from '../../stores/theoryStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';

  let activeTab = $state<'arpeggios' | 'scales' | 'groove'>('arpeggios');
  let approachStyle = $state<WalkingApproachStyle>('chromatic');
  let eucK = $state(3);
  let eucN = $state(8);
  let eucRotation = $state(0);

  const ARPEGGIO_OPTIONS: { id: ArpeggioTypeId; label: string }[] = [
    { id: 'triad', label: 'Triad' },
    { id: 'seventh', label: '7th' },
    { id: 'shell', label: 'Shell 1-3-7' },
    { id: 'ninth', label: '9th' },
    { id: 'upper_structure', label: 'Upper Struct' }
  ];

  const selectedAnalysis = $derived(
    chartStore.selectedChord
      ? analyzeRomanNumeral(
          chartStore.selectedChord.symbol,
          chartStore.project.theoryContext.keyCenter
        )
      : null
  );

  const selectedSubs = $derived(
    chartStore.selectedChord ? generateSubstitutions(chartStore.selectedChord.symbol) : []
  );

  const walkingBass = $derived(
    generateWalkingBassline(chartStore.allChords, approachStyle)
  );

  const euclidean = $derived(generateEuclideanPattern(eucK, eucN, eucRotation));

  function playWalkingBassPreview() {
    if (walkingBass.length === 0) return;
    guitarSynth.playNoteNames(
      walkingBass.slice(0, 16).map((b) => b.note),
      'scale',
      0.26
    );
  }

  function applyEuclideanGroove() {
    audioStore.setEuclideanSteps(euclidean.steps);
    audioStore.setGroove('euclidean');
  }

  const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const FRETS = Array.from({ length: 13 }, (_, i) => i);
  const STRING_INDICES_TOP_TO_BOTTOM = [1, 2, 3, 4, 5, 6]; // High E (1) to Low E (6)

  const BH_VARIANTS: { id: BarryHarrisVariant; label: string }[] = [
    { id: 'bh6dim', label: 'Major 6th-Dim' },
    { id: 'bhm6dim', label: 'Minor 6th-Dim' },
    { id: 'bh7dim', label: 'Dominant 7th-Dim' },
    { id: 'bh7b5dim', label: 'Dom 7b5-Dim' }
  ];

  const BOX_OPTIONS: { id: BoxPositionFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 1, label: 'Box 1' },
    { id: 2, label: 'Box 2' },
    { id: 3, label: 'Box 3' },
    { id: 4, label: 'Box 4' },
    { id: 5, label: 'Box 5' }
  ];

  const fretGridRows = $derived.by(() => {
    const map = new Map<string, FretPosition>();
    for (const pos of theoryStore.mappedScale.fretboardPositions) {
      if (!theoryStore.showAvoidNotes && pos.role === 'avoid') continue;
      map.set(`${pos.string}:${pos.fret}`, pos);
    }
    return STRING_INDICES_TOP_TO_BOTTOM.map((strNum) => ({
      strNum,
      cells: FRETS.map((fret) => ({
        fret,
        pos: map.get(`${strNum}:${fret}`) ?? null
      }))
    }));
  });

  const arpeggioGridRows = $derived.by(() => {
    const map = new Map<string, ArpeggioFretPosition>();
    for (const pos of theoryStore.mappedArpeggio.fretboardPositions) {
      map.set(`${pos.string}:${pos.fret}`, pos);
    }
    return STRING_INDICES_TOP_TO_BOTTOM.map((strNum) => ({
      strNum,
      cells: FRETS.map((fret) => ({
        fret,
        pos: map.get(`${strNum}:${fret}`) ?? null
      }))
    }));
  });

  function playSelectedArpeggio() {
    const notes = theoryStore.mappedArpeggio.notes;
    if (notes.length === 0) return;
    const ascending = [...notes, `${notes[0]}4`];
    guitarSynth.playNoteNames(ascending, 'scale', 0.19);
  }

  function previewUpperStructure() {
    theoryStore.setArpeggioType('upper_structure');
    const hint = theoryStore.mappedArpeggio.upperStructureHint;
    if (hint && hint.notes.length > 0) {
      guitarSynth.playNoteNames(hint.notes, 'scale', 0.19);
    } else {
      playSelectedArpeggio();
    }
  }

  function arpDotClass(role: ArpeggioFretPosition['role']): string {
    if (role === 'root') return 'arp-role-root';
    if (role === 'guide_tone') return 'arp-role-guide';
    return 'arp-role-ext';
  }

  function playSelectedScale() {
    const notes = theoryStore.mappedScale.notes;
    if (notes.length === 0) return;
    const ascending = [...notes, `${theoryStore.root}4`];
    guitarSynth.playNoteNames(ascending, 'scale', 0.22);
  }

  function playHarmonyChord(notes: string[]) {
    guitarSynth.playNoteNames(notes, 'block');
  }

  function roleDotClass(role: FretPosition['role']): string {
    if (role === 'root') return 'role-root';
    if (role === 'chord_tone') return 'role-chord';
    if (role === 'bh_tonic') return 'role-bh-tonic';
    if (role === 'bh_diminished') return 'role-bh-dim';
    if (role === 'avoid') return 'role-avoid';
    return 'role-scale';
  }
</script>

<aside class="theory-inspector" aria-label="Scale overlay and Barry Harris harmony inspector">
  <header class="inspector-header">
    <div class="inspector-head-main">
      <h2 class="inspector-title">Scale &amp; Harmony Workbench</h2>
      <p class="inspector-subtitle">
        {#if chartStore.selectedChord}
          Context for <strong>{chartStore.selectedChord.symbol}</strong>
        {:else}
          Select any chord card for scale suggestions
        {/if}
      </p>
      <div class="inspector-tabs" role="tablist" aria-label="Harmony inspector sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'arpeggios'}
          class={['tab-pill', activeTab === 'arpeggios' && 'is-active']}
          onclick={() => (activeTab = 'arpeggios')}
        >
          Arpeggios
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'scales'}
          class={['tab-pill', activeTab === 'scales' && 'is-active']}
          onclick={() => (activeTab = 'scales')}
        >
          Scales &amp; BH
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'groove'}
          class={['tab-pill', activeTab === 'groove' && 'is-active']}
          onclick={() => (activeTab = 'groove')}
        >
          Subs &amp; Rhythm
        </button>
      </div>
    </div>

    <button
      type="button"
      class="close-btn"
      aria-label="Close theory panel"
      onclick={() => uiStore.setInspectorTab('none')}
    >
      ×
    </button>
  </header>

  <div class="inspector-content">
    {#if activeTab === 'arpeggios'}
      <section class="panel-block">
        <div class="controls-row">
          <div class="select-group grow">
            <span class="block-label">Arpeggio Type ({theoryStore.mappedArpeggio.symbol})</span>
            <div class="box-filter-row" role="group" aria-label="Arpeggio type">
              {#each ARPEGGIO_OPTIONS as opt (opt.id)}
                <button
                  type="button"
                  class={['bh-tab', theoryStore.arpeggioType === opt.id && 'is-active']}
                  onclick={() => theoryStore.setArpeggioType(opt.id)}
                >
                  {opt.label}
                </button>
              {/each}
            </div>
          </div>
          <button type="button" class="play-scale-btn" onclick={playSelectedArpeggio}>
            ▶ Play Arpeggio
          </button>
        </div>

        <div class="scale-notes-row">
          <span class="notes-formula">{theoryStore.mappedArpeggio.notes.join(' · ')}</span>
          <span class="field-label tabular-nums">{theoryStore.mappedArpeggio.degreeLabels.join(' · ')}</span>
        </div>
      </section>

      <section class="panel-block" aria-label="12-fret arpeggio explorer">
        <div class="controls-row">
          <div class="legend-row">
            <span class="legend-item"><i class="swatch arp-role-root"></i>Root</span>
            <span class="legend-item"><i class="swatch arp-swatch-guide"></i>3rd / 7th</span>
            <span class="legend-item"><i class="swatch arp-swatch-ext"></i>5th / Ext</span>
          </div>
          <span class="field-label tabular-nums">
            Frets {theoryStore.mappedArpeggio.fretWindow[0]}–{Math.min(12, theoryStore.mappedArpeggio.fretWindow[1])}
          </span>
        </div>

        <div class="box-filter-row" role="group" aria-label="CAGED 5-box fret window">
          {#each BOX_OPTIONS as b (b.id)}
            <button
              type="button"
              class={['bh-tab', theoryStore.boxFilter === b.id && 'is-active']}
              onclick={() => theoryStore.setBoxFilter(b.id)}
            >
              {b.label}
            </button>
          {/each}
        </div>

        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="fretboard-scroll" role="region" aria-label="12-fret arpeggio fretboard" tabindex="0">
          <div class="fret-grid">
            <div class="fret-numbers-row">
              {#each FRETS as fret (fret)}
                <span class="fret-num tabular-nums">{fret === 0 ? 'O' : fret}</span>
              {/each}
            </div>

            {#each arpeggioGridRows as row (row.strNum)}
              <div class="string-row">
                {#each row.cells as cell (cell.fret)}
                  <div class={['fret-cell', cell.fret === 0 && 'is-nut']}>
                    {#if cell.pos}
                      <button
                        type="button"
                        class={['note-pill', 'arp-pill-btn', arpDotClass(cell.pos.role)]}
                        title={`${cell.pos.note} (${cell.pos.degreeLabel})`}
                        onclick={() => guitarSynth.scheduleNote(cell.pos!.midi, 0, 1.1, 0.8)}
                      >
                        {cell.pos.note}
                      </button>
                    {/if}
                  </div>
                {/each}
              </div>
            {/each}
          </div>
        </div>
      </section>

      {#if theoryStore.mappedArpeggio.upperStructureHint}
        <section class="panel-block">
          <div class="sub-item">
            <div>
              <strong>Upper Structure: {theoryStore.mappedArpeggio.upperStructureHint.symbol}</strong>
              <p>{theoryStore.mappedArpeggio.upperStructureHint.description}</p>
            </div>
            <button type="button" class="apply-sub-btn" onclick={previewUpperStructure}>
              Preview
            </button>
          </div>
        </section>
      {/if}
    {:else if activeTab === 'groove'}
      <section class="panel-block">
        <h3 class="block-label">Harmonic Function &amp; Substitutions</h3>
        {#if selectedAnalysis && chartStore.selectedChord}
          <div class="analysis-card">
            <div>
              <strong>{selectedAnalysis.romanNumeral}</strong>
              <span class="fn-badge">{selectedAnalysis.harmonicFunction}</span>
            </div>
            {#if selectedAnalysis.modalInterchangeSource}
              <span class="mi-note">Borrowed: {selectedAnalysis.modalInterchangeSource}</span>
            {/if}
          </div>

          {#if selectedSubs.length > 0}
            <div class="subs-list">
              {#each selectedSubs as sub (sub.rule)}
                <div class="sub-item">
                  <div>
                    <strong>{sub.label}: {sub.suggestedSymbols.join(' → ')}</strong>
                    <p>{sub.rationale}</p>
                  </div>
                  <button
                    type="button"
                    class="apply-sub-btn"
                    onclick={() =>
                      chartStore.selectedChord &&
                      chartStore.applySubstitution(chartStore.selectedChord.id, sub.suggestedSymbols)
                    }
                  >
                    Apply
                  </button>
                </div>
              {/each}
            </div>
          {:else}
            <p class="muted-note">Select a dominant 7th or major chord to inspect jazz substitutions.</p>
          {/if}
        {/if}
      </section>

      <section class="panel-block">
        <div class="controls-row">
          <div class="select-group grow">
            <label for="bass-approach-select" class="field-label">Walking Bass Approach (Beat 4)</label>
            <select id="bass-approach-select" class="panel-select" bind:value={approachStyle}>
              <option value="chromatic">Chromatic Approach</option>
              <option value="diatonic">Diatonic Step</option>
              <option value="fifth">Dominant 5th</option>
            </select>
          </div>
          <button type="button" class="play-scale-btn" onclick={playWalkingBassPreview}>
            ▶ Play Bassline
          </button>
        </div>

        <div class="bass-line-preview tabular-nums">
          {walkingBass.slice(0, 16).map((b) => b.note).join(' · ')}
        </div>
      </section>

      <section class="panel-block">
        <div class="controls-row">
          <h3 class="block-label">Euclidean Rhythm E({eucK}, {eucN}, r={eucRotation})</h3>
          <button type="button" class="apply-sub-btn" onclick={applyEuclideanGroove}>
            Use in Transport
          </button>
        </div>

        <div class="euc-controls">
          <label>k: <input type="number" min="1" max={eucN} bind:value={eucK} /></label>
          <label>n: <input type="number" min="2" max="16" bind:value={eucN} /></label>
          <label>rot: <input type="number" min="0" max={eucN - 1} bind:value={eucRotation} /></label>
          <span class="tabular-nums">Density {(euclidean.density * 100).toFixed(0)}%</span>
        </div>

        <div class="euc-steps" aria-label="Euclidean step pattern">
          {#each euclidean.steps as step, idx (idx)}
            <span class={['euc-step', step === 1 && 'is-pulse']}>{step}</span>
          {/each}
        </div>
      </section>
    {:else}
    {#if theoryStore.suggestions.length > 0}
      <section class="panel-block">
        <h3 class="block-label">Suggested Scales for {chartStore.selectedChord?.symbol}</h3>
        <div class="suggestion-strip">
          {#each theoryStore.suggestions as sug (`${sug.root}-${sug.scale.id}`)}
            <button
              type="button"
              class={[
                'suggestion-chip',
                theoryStore.root === sug.root && theoryStore.scaleId === sug.scale.id && 'is-active'
              ]}
              onclick={() => theoryStore.applySuggestion(sug.root, sug.scale.id)}
            >
              <span>{sug.root} {sug.scale.name}</span>
              <span class="tier-tag">{sug.tier.replace('_', ' ')}</span>
            </button>
          {/each}
        </div>
      </section>
    {/if}

    <section class="panel-block">
      <div class="controls-row">
        <div class="select-group">
          <label for="scale-root-select" class="field-label">Root</label>
          <select
            id="scale-root-select"
            class="panel-select"
            value={theoryStore.root}
            onchange={(e) => theoryStore.setRoot((e.currentTarget as HTMLSelectElement).value)}
          >
            {#each ROOTS as r (r)}
              <option value={r}>{r}</option>
            {/each}
          </select>
        </div>

        <div class="select-group grow">
          <label for="scale-type-select" class="field-label">Scale / Mode</label>
          <select
            id="scale-type-select"
            class="panel-select"
            value={theoryStore.scaleId}
            onchange={(e) => theoryStore.setScaleId((e.currentTarget as HTMLSelectElement).value)}
          >
            {#each SCALE_CATALOG as scale (scale.id)}
              <option value={scale.id}>{scale.name}</option>
            {/each}
          </select>
        </div>

        <button type="button" class="play-scale-btn" onclick={playSelectedScale}>
          ▶ Play Scale
        </button>
      </div>

      <div class="scale-notes-row">
        <span class="notes-formula">{theoryStore.mappedScale.notes.join(' – ')}</span>
        <div class="overlay-toggles">
          <label class="inline-check">
            <input
              type="checkbox"
              checked={theoryStore.showOnCards}
              onchange={() => theoryStore.toggleShowOnCards()}
            />
            <span>Show on cards</span>
          </label>
          <label class="inline-check">
            <input
              type="checkbox"
              checked={theoryStore.showAvoidNotes}
              onchange={() => theoryStore.toggleAvoidNotes()}
            />
            <span>Avoid notes</span>
          </label>
        </div>
      </div>
    </section>

    <section class="panel-block" aria-label="12-fret scale map">
      <div class="legend-row">
        <span class="legend-item"><i class="swatch role-root"></i>Root</span>
        <span class="legend-item"><i class="swatch role-chord"></i>Chord Tone</span>
        <span class="legend-item"><i class="swatch role-bh-tonic"></i>BH Tonic</span>
        <span class="legend-item"><i class="swatch role-bh-dim"></i>BH Dim</span>
        <span class="legend-item"><i class="swatch role-scale"></i>Scale</span>
      </div>

      <div class="box-filter-row" role="group" aria-label="CAGED 5-box fret window">
        {#each BOX_OPTIONS as b (b.id)}
          <button
            type="button"
            class={['bh-tab', theoryStore.boxFilter === b.id && 'is-active']}
            onclick={() => theoryStore.setBoxFilter(b.id)}
          >
            {b.label}
          </button>
        {/each}
      </div>

      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="fretboard-scroll" role="region" aria-label="12-fret scale fretboard" tabindex="0">
        <div class="fret-grid">
          <div class="fret-numbers-row">
            {#each FRETS as fret (fret)}
              <span class="fret-num tabular-nums">{fret === 0 ? 'O' : fret}</span>
            {/each}
          </div>

          {#each fretGridRows as row (row.strNum)}
            <div class="string-row">
              {#each row.cells as cell (cell.fret)}
                <div class={['fret-cell', cell.fret === 0 && 'is-nut']}>
                  {#if cell.pos}
                    <span
                      class={['note-pill', roleDotClass(cell.pos.role)]}
                      title={`${cell.pos.note} (${cell.pos.interval})`}
                    >
                      {cell.pos.note}
                    </span>
                  {/if}
                </div>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    </section>

    <section class="panel-block">
      <div class="bh-header">
        <h3 class="block-label">Barry Harris 8-Note Harmony ({theoryStore.root})</h3>
        <div class="bh-tabs">
          {#each BH_VARIANTS as v (v.id)}
            <button
              type="button"
              class={['bh-tab', theoryStore.bhVariant === v.id && 'is-active']}
              onclick={() => theoryStore.setBhVariant(v.id)}
            >
              {v.label}
            </button>
          {/each}
        </div>
      </div>

      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="table-scroll" role="region" aria-label="Barry Harris 8-note harmony table" tabindex="0">
        <table class="bh-table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Role</th>
              <th scope="col">Chord</th>
              <th scope="col">Notes</th>
              <th scope="col"><span class="visually-hidden">Play</span></th>
            </tr>
          </thead>
          <tbody>
            {#each theoryStore.barryHarrisTable as row (row.degree)}
              <tr>
                <td class="tabular-nums">{row.degree}</td>
                <td>
                  <span class={['role-badge', row.role === 'tonic' ? 'is-tonic' : 'is-dim']}>
                    {row.role === 'tonic' ? 'Tonic' : 'Dim7'}
                  </span>
                </td>
                <td class="chord-cell">{row.chordSymbol}</td>
                <td class="notes-cell">{row.notes.join('–')}</td>
                <td>
                  <button
                    type="button"
                    class="row-play-btn"
                    aria-label={`Play ${row.chordSymbol}`}
                    onclick={() => playHarmonyChord(row.notes)}
                  >
                    ▶
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      {#if theoryStore.borrowingHints.length > 0}
        <div class="borrowing-strip">
          <span class="block-label">1-Note Borrowing (Dim7 → Related Dom7s)</span>
          <div class="borrow-chips">
            {#each theoryStore.borrowingHints as hint (hint.resultingChord)}
              <button
                type="button"
                class="suggestion-chip"
                onclick={() => playHarmonyChord(hint.notes)}
                title={hint.borrowedFrom}
              >
                <strong>{hint.resultingChord}</strong>
                <span>({hint.borrowedFrom})</span>
              </button>
            {/each}
          </div>
        </div>
      {/if}
    </section>
    {/if}
  </div>
</aside>

<style>
  .theory-inspector {
    display: flex;
    flex-direction: column;
    block-size: 100%;
    background-color: var(--surface-panel);
    border-inline-start: 1px solid var(--border-subtle);
    overflow: hidden;
  }

  .inspector-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-4);
    border-block-end: 1px solid var(--border-subtle);
  }

  .inspector-head-main {
    min-inline-size: 0;
    flex: 1;
  }

  .inspector-title {
    font-size: var(--text-section);
    font-weight: 700;
  }

  .inspector-subtitle {
    margin-block-start: 2px;
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .close-btn {
    min-inline-size: 28px;
    min-block-size: 28px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: transparent;
    font-size: 1.1rem;
    line-height: 1;
    color: var(--text-secondary);
  }

  .inspector-content {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .panel-block {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .block-label {
    font-size: var(--text-micro);
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .suggestion-strip {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }

  .suggestion-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 26px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .suggestion-chip.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--text-primary);
    font-weight: 600;
  }

  .tier-tag {
    font-size: 0.625rem;
    color: var(--text-muted);
    text-transform: capitalize;
  }

  .controls-row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--space-2);
  }

  .select-group {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .select-group.grow {
    flex: 1;
    min-inline-size: 160px;
  }

  .field-label {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .panel-select {
    min-block-size: 30px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
  }

  .play-scale-btn {
    min-block-size: 30px;
    padding-inline: var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .scale-notes-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
  }

  .notes-formula {
    font-family: var(--font-mono);
    font-size: var(--text-meta);
    font-weight: 600;
  }

  .inline-check {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: var(--text-micro);
    color: var(--text-secondary);
    cursor: pointer;
  }

  .overlay-toggles {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
  }

  .legend-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .box-filter-row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .borrowing-strip {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-block-start: var(--space-2);
  }

  .borrow-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .swatch {
    display: inline-block;
    inline-size: 9px;
    block-size: 9px;
    border-radius: var(--radius-pill);
  }

  .fretboard-scroll {
    overflow-x: auto;
    padding: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
  }

  .fret-grid {
    min-inline-size: 460px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .fret-numbers-row,
  .string-row {
    display: grid;
    grid-template-columns: repeat(13, minmax(0, 1fr));
  }

  .fret-num {
    text-align: center;
    font-size: 0.65rem;
    color: var(--text-muted);
    padding-block-end: 2px;
  }

  .fret-cell {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    block-size: 24px;
    border-inline-end: 1px solid var(--border-subtle);
  }

  .fret-cell.is-nut {
    border-inline-end: 3px solid var(--fretboard-nut);
  }

  .fret-cell::before {
    content: '';
    position: absolute;
    inset-inline: 0;
    inset-block-start: 50%;
    block-size: 1px;
    background-color: var(--fretboard-fret);
    z-index: 0;
  }

  .note-pill {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: 20px;
    block-size: 18px;
    padding-inline: 3px;
    border-radius: var(--radius-pill);
    font-size: 0.625rem;
    font-weight: 700;
    color: #ffffff;
  }

  .role-root { background-color: var(--color-root); }
  .role-chord { background-color: var(--color-guide-tone); }
  .role-bh-tonic { background-color: var(--color-bh-tonic); }
  .role-bh-dim { background-color: var(--color-bh-dim); }
  .role-avoid { background-color: var(--color-avoid-note); }
  .role-scale {
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    border: 1px solid var(--border-strong);
  }

  .arp-pill-btn {
    border: 0;
    cursor: pointer;
    transition: transform 90ms ease;
  }

  .arp-pill-btn:hover {
    transform: scale(1.12);
  }

  .arp-role-root {
    background-color: var(--color-root);
    color: var(--color-accent-text);
    border-radius: var(--radius-pill);
  }

  .arp-role-guide,
  .arp-swatch-guide {
    background-color: var(--color-guide-tone);
    color: #042f2e;
    border-radius: 4px;
  }

  .arp-role-ext,
  .arp-swatch-ext {
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
  }

  .bh-header {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .bh-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }

  .bh-tab {
    min-block-size: 24px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .bh-tab.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--text-primary);
    font-weight: 600;
  }

  .table-scroll {
    overflow-x: auto;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
  }

  .bh-table {
    inline-size: 100%;
    border-collapse: collapse;
    font-size: var(--text-micro);
  }

  .bh-table th,
  .bh-table td {
    padding: 6px 8px;
    text-align: start;
    border-block-end: 1px solid var(--border-subtle);
  }

  .bh-table tr:last-child td {
    border-block-end: 0;
  }

  .bh-table th {
    font-weight: 700;
    color: var(--text-muted);
  }

  .role-badge {
    display: inline-block;
    padding: 1px 6px;
    border-radius: var(--radius-pill);
    font-weight: 600;
    color: #ffffff;
  }

  .role-badge.is-tonic { background-color: var(--color-bh-tonic); }
  .role-badge.is-dim { background-color: var(--color-bh-dim); }

  .chord-cell {
    font-weight: 700;
    color: var(--text-primary);
  }

  .notes-cell {
    font-family: var(--font-mono);
    color: var(--text-secondary);
  }

  .row-play-btn {
    min-inline-size: 24px;
    min-block-size: 24px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-secondary);
    font-size: 0.7rem;
  }

  .row-play-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .inspector-tabs {
    display: inline-flex;
    gap: 4px;
    margin-block-start: var(--space-2);
    padding: 2px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-canvas);
  }

  .tab-pill {
    padding: 3px 8px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .tab-pill.is-active {
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-weight: 600;
  }

  .analysis-card,
  .sub-item,
  .bass-line-preview {
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
  }

  .analysis-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .fn-badge {
    margin-inline-start: 6px;
    padding: 1px 6px;
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    text-transform: capitalize;
  }

  .mi-note,
  .muted-note {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .subs-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .sub-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .sub-item p {
    margin-block-start: 2px;
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .apply-sub-btn {
    min-block-size: 26px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    font-weight: 600;
    flex-shrink: 0;
  }

  .bass-line-preview {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .euc-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    font-size: var(--text-micro);
  }

  .euc-controls input {
    inline-size: 48px;
    padding: 2px 4px;
    border: 1px solid var(--border-subtle);
    border-radius: 4px;
    background-color: var(--surface-card);
  }

  .euc-steps {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .euc-step {
    inline-size: 22px;
    block-size: 22px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--border-subtle);
    border-radius: 4px;
    background-color: var(--surface-card);
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .euc-step.is-pulse {
    background-color: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-accent-text);
    font-weight: 700;
  }

  @media (max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse)) {
    .theory-inspector {
      border-inline-start: 0;
      inline-size: 100%;
    }

    .inspector-header {
      padding: 12px;
    }

    .close-btn {
      display: none;
    }

    .inspector-tabs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      inline-size: 100%;
      margin-block-start: 10px;
      padding: 3px;
      border-radius: 10px;
    }

    .tab-pill {
      min-block-size: 36px;
      padding: 4px 6px;
      font-size: 0.75rem;
      border-radius: 7px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .inspector-content {
      padding: 12px 12px 20px;
      gap: 16px;
    }

    .bh-tab,
    .suggestion-chip,
    .apply-sub-btn {
      min-block-size: 34px;
      padding-inline: 10px;
      font-size: 0.75rem;
    }

    .play-scale-btn {
      min-block-size: 38px;
      padding-inline: 14px;
    }

    .panel-select,
    .euc-controls input {
      font-size: 16px;
      min-block-size: 38px;
    }
  }
</style>
