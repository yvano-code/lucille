<script lang="ts">
  import type { WorkspaceViewMode } from '../../types/schema';
  import { audioStore } from '../../stores/audioStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import AudioTransportBar from '../audio/AudioTransportBar.svelte';
  import ChordPickerDialog from '../modals/ChordPickerDialog.svelte';
  import ImportExportModal from '../modals/ImportExportModal.svelte';
  import OnboardingOverlay from '../modals/OnboardingOverlay.svelte';
  import ProjectModal from '../modals/ProjectModal.svelte';
  import ScaleOverlayPanel from '../modals/ScaleOverlayPanel.svelte';
  import TunerModal from '../modals/TunerModal.svelte';
  import TuningModal from '../modals/TuningModal.svelte';
  import TranscriptParserDrawer from '../parser/TranscriptParserDrawer.svelte';
  import ChordGridCanvas from '../workspace/ChordGridCanvas.svelte';
  import LibraryBrowser from '../workspace/LibraryBrowser.svelte';
  import ContextMenu from './ContextMenu.svelte';
  import LibrarySidebar from './LibrarySidebar.svelte';
  import FullBleedOmnibox from './FullBleedOmnibox.svelte';
  import MobileBottomDock from './MobileBottomDock.svelte';
  import MobileTopBar from './MobileTopBar.svelte';
  import TopToolbar from './TopToolbar.svelte';

  const MOBILE_VIEW_MODES: { id: WorkspaceViewMode; label: string }[] = [
    { id: 'chord_view', label: 'Viewer' },
    { id: 'chords', label: 'Chords' },
    { id: 'staff', label: 'Staff' },
    { id: 'tab', label: 'TAB' },
    { id: 'combined_3in1', label: '3-in-1' }
  ];

  const tunerInlineOpen = $derived(
    uiStore.isMobileViewport && !uiStore.focusMode && uiStore.tunerOpen
  );
  const theoryOpen = $derived(
    !uiStore.focusMode && uiStore.inspectorTab === 'theory' && !tunerInlineOpen
  );
  const parserOpen = $derived(
    !uiStore.focusMode && uiStore.inspectorTab === 'parser' && !tunerInlineOpen
  );

  let chromeDimmed = $state(false);
  let idleTimer: number | null = null;

  function wakeChrome() {
    chromeDimmed = false;
    if (idleTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(idleTimer);
      idleTimer = null;
    }
    if (uiStore.focusMode && audioStore.isPlaying && typeof window !== 'undefined') {
      idleTimer = window.setTimeout(() => {
        if (uiStore.focusMode && audioStore.isPlaying) {
          chromeDimmed = true;
        }
      }, 3000);
    }
  }

  $effect(() => {
    if (uiStore.focusMode && audioStore.isPlaying) {
      wakeChrome();
    } else {
      chromeDimmed = false;
      if (idleTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
    }
  });
</script>

<svelte:window onpointermove={wakeChrome} onkeydown={wakeChrome} />

<div
  class="app-shell"
  data-focus={uiStore.focusMode ? 'true' : 'false'}
  data-sidebar-open={uiStore.sidebarOpen ? 'true' : 'false'}
  data-theory-open={theoryOpen ? 'true' : 'false'}
  data-tuner-inline={tunerInlineOpen ? 'true' : 'false'}
>
  <a href="#main-canvas" class="skip-link visually-hidden">Skip to chord chart</a>

  {#if !uiStore.focusMode}
    <header class="shell-topbar">
      <div class="desktop-only-chrome">
        <TopToolbar />
      </div>
      <div class="mobile-only-chrome">
        <MobileTopBar />
      </div>
      <FullBleedOmnibox />
    </header>
  {/if}

  <div class="shell-body">
    {#if !uiStore.focusMode && uiStore.sidebarOpen}
      <div
        class="sidebar-backdrop"
        aria-hidden="true"
        onclick={() => uiStore.setSidebarOpen(false)}
      ></div>
      <aside id="library-sidebar" class="shell-sidebar" aria-label="Library navigation">
        <LibrarySidebar />
      </aside>
    {/if}

    <main id="main-canvas" tabindex="-1" class={['shell-main', parserOpen && 'is-parser-open']}>
      {#if !uiStore.focusMode && uiStore.workspaceSurface === 'editor' && !parserOpen && !theoryOpen}
        <div class="mobile-view-strip" role="group" aria-label="Workspace view mode">
          {#each MOBILE_VIEW_MODES as mode (mode.id)}
            <button
              type="button"
              class="mobile-view-btn"
              aria-pressed={uiStore.activeView === mode.id}
              onclick={() => uiStore.setActiveView(mode.id)}
            >
              {mode.label}
            </button>
          {/each}
        </div>
      {/if}

      {#if parserOpen}
        <TranscriptParserDrawer />
      {/if}

      {#if uiStore.focusMode}
        <button
          type="button"
          class={['focus-exit-pill', chromeDimmed && 'is-dimmed']}
          onclick={() => uiStore.setFocusMode(false)}
        >
          Exit Focus (Esc)
        </button>
      {/if}
      <div class="main-surface-content">
        {#if uiStore.workspaceSurface === 'library'}
          <LibraryBrowser />
        {:else}
          <ChordGridCanvas />
        {/if}
      </div>
    </main>

    {#if theoryOpen}
      <div class="shell-inspector">
        <ScaleOverlayPanel />
      </div>
    {/if}

    {#if tunerInlineOpen}
      <div class="shell-tuner">
        <TunerModal open={true} inlineMode={true} onClose={() => uiStore.closeTuner()} />
      </div>
    {/if}
  </div>

  <footer class="shell-transport">
    <div class="desktop-only-chrome">
      <AudioTransportBar />
    </div>
    <div class="mobile-only-chrome">
      <MobileBottomDock />
    </div>
  </footer>

  <TuningModal />
  <ImportExportModal />
  <ProjectModal />
  {#if !uiStore.isMobileViewport}
    <TunerModal open={uiStore.tunerOpen} onClose={() => uiStore.closeTuner()} />
  {/if}
  <OnboardingOverlay />
  <ContextMenu />
  <ChordPickerDialog />
</div>

<style>
  .app-shell {
    display: grid;
    grid-template-rows: auto 1fr auto;
    block-size: 100dvh;
    overflow: hidden;
    background-color: var(--surface-canvas);
  }

  .app-shell[data-focus='true'] {
    grid-template-rows: 1fr auto;
  }

  .shell-topbar {
    position: relative;
    z-index: 40;
  }

  .shell-body {
    position: relative;
    display: grid;
    grid-template-columns: 1fr;
    min-block-size: 0;
    overflow: hidden;
  }

  @media (min-width: 1200px) {
    .app-shell[data-sidebar-open='true'][data-focus='false'] .shell-body {
      grid-template-columns: var(--sidebar-width) 1fr;
    }

    .app-shell[data-sidebar-open='false'][data-theory-open='true'][data-focus='false'] .shell-body {
      grid-template-columns: 1fr minmax(340px, 420px);
    }

    .app-shell[data-sidebar-open='true'][data-theory-open='true'][data-focus='false'] .shell-body {
      grid-template-columns: var(--sidebar-width) 1fr minmax(340px, 400px);
    }
  }

  .shell-sidebar {
    min-block-size: 0;
    background-color: var(--surface-panel);
    border-inline-end: 1px solid var(--border-subtle);
  }

  .shell-inspector,
  .shell-tuner {
    min-block-size: 0;
    overflow: hidden;
  }

  .sidebar-backdrop {
    display: none;
  }

  .shell-main {
    position: relative;
    min-block-size: 0;
    overflow-y: auto;
    scrollbar-gutter: stable;
    overscroll-behavior: contain;
  }

  .focus-exit-pill {
    position: fixed;
    inset-block-start: var(--space-3);
    inset-inline-end: var(--space-4);
    z-index: 30;
    min-block-size: 30px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    font-size: var(--text-meta);
    font-weight: 600;
    transition: opacity 250ms ease;
  }

  .focus-exit-pill.is-dimmed {
    opacity: 0.25;
  }

  .shell-transport {
    z-index: 20;
  }

  .mobile-only-chrome,
  .mobile-view-strip {
    display: none;
  }

  @media (max-width: 1199px) {
    .app-shell[data-sidebar-open='true'][data-focus='false'] .shell-body,
    .app-shell[data-sidebar-open='true'][data-theory-open='true'][data-focus='false'] .shell-body {
      grid-template-columns: 1fr;
    }

    .app-shell[data-theory-open='true'][data-focus='false'] .shell-body {
      grid-template-columns: 1fr;
    }

    .sidebar-backdrop {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 35;
      background-color: rgba(0, 0, 0, 0.35);
    }

    .shell-sidebar {
      position: fixed;
      inset-block: 0;
      inset-inline-start: 0;
      inline-size: min(var(--sidebar-width), 82dvw);
      z-index: 40;
    }

    .shell-inspector {
      position: fixed;
      inset-block: var(--toolbar-height) var(--transport-height);
      inset-inline-end: 0;
      inline-size: min(420px, 92dvw);
      z-index: 34;
    }
  }

  @media (max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse)) {
    .desktop-only-chrome {
      display: none;
    }

    .mobile-only-chrome {
      display: block;
    }

    .shell-main {
      scroll-padding-bottom: calc(7rem + env(safe-area-inset-bottom, 0px));
    }

    .mobile-view-strip {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 4px;
      margin: 8px 12px 0;
      padding: 3px;
      border: 1px solid var(--border-subtle);
      border-radius: 13px;
      background-color: var(--surface-panel);
    }

    .mobile-view-btn {
      min-block-size: 36px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--text-secondary);
      font-size: 0.75rem;
      font-weight: 600;
    }

    .mobile-view-btn[aria-pressed='true'] {
      background-color: var(--color-accent);
      color: var(--color-accent-text);
    }

    .shell-main.is-parser-open .main-surface-content {
      display: none;
    }

    .app-shell[data-theory-open='true'][data-focus='false'] .shell-main,
    .app-shell[data-tuner-inline='true'][data-focus='false'] .shell-main {
      display: none;
    }

    .app-shell[data-tuner-inline='true'][data-focus='false'] .shell-inspector {
      display: none;
    }

    .app-shell[data-theory-open='true'][data-focus='false'] .shell-inspector,
    .app-shell[data-tuner-inline='true'][data-focus='false'] .shell-tuner {
      position: static;
      inset: auto;
      inline-size: 100%;
      block-size: 100%;
      min-block-size: 0;
      z-index: auto;
      overflow-y: auto;
    }

    .shell-sidebar {
      padding-block-start: env(safe-area-inset-top, 0px);
      padding-block-end: env(safe-area-inset-bottom, 0px);
    }
  }

  @media print {
    .app-shell {
      display: block;
      block-size: auto;
      overflow: visible;
    }

    .shell-topbar,
    .shell-sidebar,
    .shell-inspector,
    .sidebar-backdrop,
    .shell-transport,
    .focus-exit-pill {
      display: none !important;
    }

    .shell-body,
    .shell-main {
      display: block;
      overflow: visible;
    }
  }
</style>
