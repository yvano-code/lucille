<script lang="ts">
  import { exportChartToPng, triggerPrintPdf } from '../../engine/chartExporter';
  import {
    exportJsonFile,
    pickJsonFileTauri,
    serializeChartJson,
    slugifyFilename,
    validateAndParseChartJson
  } from '../../engine/jsonExport';
  import { isTauriRuntime } from '../../engine/storageAdapter';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';

  let dialogEl: HTMLDialogElement | undefined = $state();
  let importText = $state('');
  let validationErrors = $state<string[]>([]);
  let statusMessage = $state<string | null>(null);
  let exportingPng = $state(false);

  $effect(() => {
    if (!dialogEl) return;
    if (uiStore.importExportOpen && !dialogEl.open) {
      validationErrors = [];
      statusMessage = null;
      dialogEl.showModal();
    } else if (!uiStore.importExportOpen && dialogEl.open) {
      dialogEl.close();
    }
  });

  function handleClose() {
    uiStore.closeImportExport();
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === dialogEl) {
      handleClose();
    }
  }

  async function handleExportJson() {
    const json = serializeChartJson(chartStore.project);
    const saved = await exportJsonFile(
      `${slugifyFilename(chartStore.project.meta.title)}.lucille.json`,
      json
    );
    if (saved) {
      statusMessage = 'Exported structured v1 JSON chart.';
    }
  }

  async function handleExportPng() {
    const root = document.getElementById('main-canvas');
    if (!root) return;
    exportingPng = true;
    statusMessage = null;
    try {
      await exportChartToPng(chartStore.project, root);
      statusMessage = 'Exported 2x high-DPI PNG (anti-clipped SVG diagrams).';
    } finally {
      exportingPng = false;
    }
  }

  function handlePrintPdf() {
    handleClose();
    window.setTimeout(() => triggerPrintPdf(), 80);
  }

  async function handleNativePickJson() {
    const content = await pickJsonFileTauri();
    if (!content) return;
    importText = content;
    validationErrors = [];
    statusMessage = 'Loaded JSON file. Click Validate & Import to open.';
  }

  async function handleFileSelected(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    importText = await file.text();
    validationErrors = [];
    statusMessage = `Loaded "${file.name}". Click Validate & Import to open.`;
  }

  async function handleImportJson() {
    validationErrors = [];
    statusMessage = null;
    const res = validateAndParseChartJson(importText);
    if (!res.ok) {
      validationErrors = res.errors;
      return;
    }
    await chartStore.importChart(res.chart);
    uiStore.setWorkspaceSurface('editor');
    handleClose();
  }
</script>

<dialog
  bind:this={dialogEl}
  class="io-dialog"
  aria-labelledby="io-dialog-title"
  onclose={handleClose}
  onclick={handleBackdropClick}
>
  <div class="dialog-panel">
    <header class="dialog-header">
      <div>
        <h2 id="io-dialog-title" class="dialog-title">Import &amp; Export</h2>
        <p class="dialog-subtitle">
          Lossless v1 JSON schema, 2x PNG raster export, and clip-free Print / PDF.
        </p>
      </div>
      <button type="button" class="close-btn" aria-label="Close import/export dialog" onclick={handleClose}>
        ×
      </button>
    </header>

    <section class="export-section">
      <h3 class="section-label">Export Active Chart: {chartStore.project.meta.title}</h3>
      <div class="export-buttons">
        <button type="button" class="primary-btn" onclick={handleExportJson}>
          Export .lucille.json
        </button>
        <button
          type="button"
          class="secondary-btn"
          disabled={exportingPng || uiStore.workspaceSurface !== 'editor'}
          onclick={handleExportPng}
        >
          {exportingPng ? 'Rendering PNG…' : 'Export PNG (2x)'}
        </button>
        <button
          type="button"
          class="secondary-btn"
          disabled={uiStore.workspaceSurface !== 'editor'}
          onclick={handlePrintPdf}
        >
          Print / PDF
        </button>
      </div>
      {#if statusMessage}
        <p class="status-msg">{statusMessage}</p>
      {/if}
    </section>

    <section class="import-section">
      <div class="import-header">
        <h3 class="section-label">Import Structured JSON</h3>
        {#if isTauriRuntime()}
          <button type="button" class="secondary-btn" onclick={handleNativePickJson}>
            Choose .json file…
          </button>
        {:else}
          <label class="file-picker-label">
            <span>Choose .json file</span>
            <input type="file" accept=".json,application/json" onchange={handleFileSelected} />
          </label>
        {/if}
      </div>

      <label for="json-import-textarea" class="visually-hidden">Paste Lucille JSON</label>
      <textarea
        id="json-import-textarea"
        class="json-textarea"
        rows="7"
        spellcheck="false"
        placeholder='Paste Lucille v1 JSON here (schemaVersion: "1.0.0")…'
        bind:value={importText}
      ></textarea>

      {#if validationErrors.length > 0}
        <ul class="error-list" role="alert">
          {#each validationErrors as err (err)}
            <li>{err}</li>
          {/each}
        </ul>
      {/if}

      <div class="import-footer">
        <button
          type="button"
          class="primary-btn"
          disabled={!importText.trim()}
          onclick={handleImportJson}
        >
          Validate &amp; Import Chart
        </button>
      </div>
    </section>
  </div>
</dialog>

<style>
  .io-dialog {
    inline-size: min(580px, calc(100dvw - 32px));
    padding: 0;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background-color: var(--surface-elevated);
    color: var(--text-primary);
  }

  .io-dialog::backdrop {
    background-color: rgba(0, 0, 0, 0.45);
  }

  .dialog-panel {
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .dialog-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .dialog-title {
    font-size: var(--text-title);
    font-weight: 700;
  }

  .dialog-subtitle {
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

  .export-section,
  .import-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .section-label {
    font-size: var(--text-micro);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .export-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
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

  .secondary-btn {
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
    font-weight: 600;
  }

  .status-msg {
    font-size: var(--text-meta);
    color: var(--color-guide-tone);
  }

  .import-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .file-picker-label {
    position: relative;
    display: inline-flex;
    align-items: center;
    min-block-size: 28px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    cursor: pointer;
  }

  .file-picker-label input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  .json-textarea {
    inline-size: 100%;
    padding: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    resize: vertical;
  }

  .error-list {
    margin: 0;
    padding-inline-start: var(--space-4);
    font-size: var(--text-meta);
    color: var(--color-avoid-note);
  }

  .import-footer {
    display: flex;
    justify-content: flex-end;
  }
</style>
