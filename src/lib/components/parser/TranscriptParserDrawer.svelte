<script lang="ts">
  import {
    parseChordTranscript,
    parseWithOptionalOllama
  } from '../../engine/chordParser';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';

  const SAMPLE_PRESETS = [
    {
      label: 'Autumn Leaves',
      title: 'Autumn Leaves (Full Form)',
      text: `[A Section]
| Cm7 | F7 | Bbmaj7 | Ebmaj7 |
| Am7b5 | D7b9 | Gm6 | Gm7 |

[B Section]
| Am7b5 | D7b9 | Gm7 | % |
| Cm7 | F7 | Bbmaj7 | % |`
    },
    {
      label: 'Jazz Blues (Bb)',
      title: 'Bb Jazz Blues (12-Bar)',
      text: `[Chorus]
| Bb7 | Eb7 | Bb7 | Fm7 Bb7 |
| Eb7 | Edim7 | Bb7 | G7b9 |
| Cm7 | F7 | Bb7 G7 | Cm7 F7 |`
    },
    {
      label: 'Lyrics + Chords',
      title: 'Midnight Songwriter Sketch',
      text: `[Verse]
Cm7         F7
Waiting for the rain to clear
Bbmaj7      Ebmaj7
Every open chord rings near

[Bridge]
Am7b5       D7b9         Gm6
Turn the page and start again`
    }
  ];

  let rawText = $state(SAMPLE_PRESETS[0].text);
  let chartTitle = $state('');
  let useOllama = $state(false);
  let isCleaning = $state(false);
  let statusNotice = $state<string | null>(null);

  const livePreview = $derived(parseChordTranscript(rawText));

  function loadPreset(preset: (typeof SAMPLE_PRESETS)[number]) {
    rawText = preset.text;
    chartTitle = preset.title;
    statusNotice = null;
  }

  function applyAndRevealParsedChart(parsed: ReturnType<typeof parseChordTranscript>, closeDrawer: boolean) {
    chartStore.applyParsedTranscript(parsed, chartTitle || undefined);
    uiStore.setWorkspaceSurface('editor');
    if (uiStore.activeView === 'chord_view') {
      uiStore.setActiveView('chords');
    }
    if (closeDrawer) {
      uiStore.setInspectorTab('none');
    }
    if (typeof document !== 'undefined') {
      document.getElementById('main-canvas')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleParseOffline() {
    statusNotice = null;
    if (livePreview.totalChords === 0) {
      statusNotice = livePreview.warnings[0] ?? 'Enter at least one valid chord symbol.';
      return;
    }
    applyAndRevealParsedChart(livePreview, true);
  }

  async function handleCleanWithOllama() {
    statusNotice = null;
    isCleaning = true;
    try {
      const result = await parseWithOptionalOllama(rawText, true, {
        model: chartStore.project.settings.ollamaModel
      });
      rawText = result.cleanedText;
      if (result.error) {
        statusNotice = `Offline fallback used: ${result.error}`;
      } else if (result.usedOllama) {
        statusNotice = `Cleaned via local Ollama (${result.parsed.totalChords} chords validated).`;
      }
      if (result.parsed.totalChords > 0) {
        applyAndRevealParsedChart(result.parsed, !result.error);
      } else if (!result.error) {
        statusNotice = result.parsed.warnings[0] ?? 'Enter at least one valid chord symbol.';
      }
    } finally {
      isCleaning = false;
    }
  }
</script>

<section class="parser-drawer" aria-label="Transcript and chord parser">
  <header class="drawer-header">
    <div>
      <h2 class="drawer-title">Transcript &amp; Progression Parser</h2>
      <p class="drawer-subtitle">
        Paste barlines, chord-over-lyrics, or raw transcripts. Validates 100% offline with tonal.js and loads the chords into the chart grid.
      </p>
    </div>

    <div class="header-actions">
      <div class="preset-chips">
        {#each SAMPLE_PRESETS as preset (preset.label)}
          <button
            type="button"
            class="preset-chip"
            onclick={() => loadPreset(preset)}
          >
            {preset.label}
          </button>
        {/each}
      </div>

      <button
        type="button"
        class="close-btn"
        aria-label="Close parser drawer"
        onclick={() => uiStore.setInspectorTab('none')}
      >
        ×
      </button>
    </div>
  </header>

  <div class="drawer-body">
    <div class="input-row">
      <label for="parsed-chart-title" class="visually-hidden">Optional chart title</label>
      <input
        id="parsed-chart-title"
        type="text"
        class="title-input"
        placeholder="Optional chart title (keeps current title if blank)…"
        bind:value={chartTitle}
      />

      <label class="ollama-toggle">
        <input type="checkbox" bind:checked={useOllama} />
        <span>Local Ollama Cleanup (localhost:11434)</span>
      </label>
    </div>

    <label for="transcript-textarea" class="visually-hidden">Chord transcript text</label>
    <textarea
      id="transcript-textarea"
      class="transcript-textarea"
      rows="6"
      spellcheck="false"
      bind:value={rawText}
      placeholder="| Cm7 | F7 | Bbmaj7 | Ebmaj7 |"
    ></textarea>

    <div class="drawer-footer">
      <div class="preview-summary tabular-nums">
        <span>{livePreview.sections.length} section{livePreview.sections.length === 1 ? '' : 's'}</span>
        <span aria-hidden="true">·</span>
        <span>{livePreview.totalChords} chord{livePreview.totalChords === 1 ? '' : 's'} detected</span>
        {#if statusNotice}
          <span class="status-notice">{statusNotice}</span>
        {/if}
      </div>

      <div class="submit-actions">
        {#if useOllama}
          <button
            type="button"
            class="secondary-btn"
            disabled={isCleaning || !rawText.trim()}
            onclick={handleCleanWithOllama}
          >
            {isCleaning ? 'Cleaning…' : 'Clean w/ Ollama & Parse'}
          </button>
        {/if}
        <button
          type="button"
          class="primary-btn"
          title="Replace the active chart with these detected sections and chords and switch to Chords view"
          disabled={livePreview.totalChords === 0}
          onclick={handleParseOffline}
        >
          Parse to Grid
        </button>
      </div>
    </div>
  </div>
</section>

<style>
  .parser-drawer {
    padding: var(--space-4) var(--space-8);
    background-color: var(--surface-panel);
    border-block-end: 1px solid var(--border-subtle);
  }

  .drawer-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
    margin-block-end: var(--space-3);
  }

  .drawer-title {
    font-size: var(--text-section);
    font-weight: 700;
    color: var(--text-primary);
  }

  .drawer-subtitle {
    margin-block-start: 2px;
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .preset-chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }

  .preset-chip {
    min-block-size: 26px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .preset-chip:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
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

  .drawer-body {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    max-inline-size: 1440px;
    margin-inline: auto;
  }

  .input-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .title-input {
    flex: 1 1 240px;
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
  }

  .ollama-toggle {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-meta);
    color: var(--text-secondary);
    cursor: pointer;
  }

  .transcript-textarea {
    inline-size: 100%;
    padding: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    font-family: var(--font-mono);
    font-size: var(--text-meta);
    line-height: 1.5;
    resize: vertical;
  }

  .drawer-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .preview-summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .status-notice {
    color: var(--color-accent);
    font-weight: 500;
  }

  .submit-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .secondary-btn {
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
    font-weight: 600;
  }

  .primary-btn {
    min-block-size: 32px;
    padding-inline: var(--space-4);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  @media (max-width: 1023px) {
    .parser-drawer {
      padding: var(--space-4);
    }
  }

  @media (max-width: 640px) {
    .parser-drawer {
      padding: 12px;
      border-block-end: 0;
    }

    .transcript-textarea,
    .title-input {
      font-size: 16px;
    }

    .submit-actions {
      inline-size: 100%;
    }

    .submit-actions button {
      flex: 1;
      min-block-size: 40px;
    }
  }
</style>
