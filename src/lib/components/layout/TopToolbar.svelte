<script lang="ts">
  import { TUNING_PRESETS } from '../../engine/chordDb';
  import {
    i18nStore,
    LOCALE_OPTIONS,
    type AppLocale,
    type NotationSystem
  } from '../../i18n/i18nStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { contextMenuStore, type ContextMenuEntry } from '../../stores/contextMenuStore.svelte';
  import { onboardingStore } from '../../stores/onboardingStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { ThemePreference, TuningPresetId, WorkspaceViewMode } from '../../types/schema';
  import { workspaceTabsStore, type WorkspaceTab } from '../../workspace/workspaceTabsStore.svelte';

  const VIEW_MODES: { id: WorkspaceViewMode; label: string }[] = [
    { id: 'chord_view', label: 'Viewer' },
    { id: 'chords', label: 'Chords' },
    { id: 'staff', label: 'Staff' },
    { id: 'tab', label: 'TAB' },
    { id: 'combined_3in1', label: '3-in-1' }
  ];

  const THEMES: { id: ThemePreference; label: string; scheme: 'Dark' | 'Light' }[] = [
    { id: 'lucille', label: 'Lucille', scheme: 'Dark' },
    { id: 'warm-paper', label: 'Warm Paper', scheme: 'Light' },
    { id: 'acoustic-daylight', label: 'Daylight', scheme: 'Light' },
    { id: 'studio-dark', label: 'Studio Dark', scheme: 'Dark' },
    { id: 'sunburst-vintage', label: 'Sunburst', scheme: 'Dark' }
  ];

  let menuOpen = $state(false);
  let themeMenuOpen = $state(false);
  let menuContainerEl: HTMLDivElement | undefined = $state();
  let themeContainerEl: HTMLDivElement | undefined = $state();
  let viewSwitcherEl: HTMLDivElement | undefined = $state();
  let viewPillLeft = $state(0);
  let viewPillWidth = $state(0);
  let viewPillReady = $state(false);

  function syncViewGlidePill() {
    if (!viewSwitcherEl) return;
    const activeBtn = viewSwitcherEl.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!activeBtn) return;
    viewPillLeft = activeBtn.offsetLeft;
    viewPillWidth = activeBtn.offsetWidth;
    viewPillReady = true;
  }

  $effect(() => {
    // Track uiStore.activeView and re-measure when layout shifts
    void uiStore.activeView;
    queueMicrotask(syncViewGlidePill);
  });

  $effect(() => {
    if (!viewSwitcherEl || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(syncViewGlidePill);
    obs.observe(viewSwitcherEl);
    return () => obs.disconnect();
  });

  function activateTab(tab: WorkspaceTab) {
    workspaceTabsStore.updateActiveTabState(chartStore.project, {
      viewMode: uiStore.activeView,
      gridColumns: chartStore.project.settings.gridColumns,
      selectedChordId: chartStore.selectedChordId
    });
    const target = workspaceTabsStore.switchToTab(tab.tabId);
    if (!target) return;
    if (target.projectSnapshot) {
      chartStore.hydrateFromTabSnapshot(target.projectSnapshot, target.sessionState.selectedChordId);
    }
    uiStore.setActiveView(target.sessionState.viewMode);
    uiStore.setWorkspaceSurface('editor');
  }

  async function handleNewBlankTab() {
    workspaceTabsStore.updateActiveTabState(chartStore.project, {
      viewMode: uiStore.activeView,
      gridColumns: chartStore.project.settings.gridColumns,
      selectedChordId: chartStore.selectedChordId
    });
    uiStore.openNewProjectModal();
  }

  function handleTabContextMenu(e: MouseEvent, tab: WorkspaceTab) {
    const items: ContextMenuEntry[] = [
      {
        id: 'tab-new-proj',
        label: 'New Project…',
        onSelect: handleNewBlankTab
      },
      {
        id: 'tab-edit',
        label: 'Rename / Project Details…',
        onSelect: () => {
          activateTab(tab);
          uiStore.openEditProjectModal();
        }
      },
      {
        id: 'tab-dup',
        label: 'Duplicate in New Tab',
        onSelect: () => {
          const copy = workspaceTabsStore.duplicateTab(tab.tabId, chartStore.project);
          if (copy?.projectSnapshot) {
            chartStore.hydrateFromTabSnapshot(
              copy.projectSnapshot,
              copy.sessionState.selectedChordId
            );
            uiStore.setActiveView(copy.sessionState.viewMode);
            uiStore.setWorkspaceSurface('editor');
          }
        }
      },
      {
        id: 'tab-pin',
        label: tab.isPinned ? 'Unpin Tab' : 'Pin Tab',
        checked: tab.isPinned,
        onSelect: () => workspaceTabsStore.togglePinTab(tab.tabId)
      },
      { type: 'divider' },
      {
        id: 'tab-close',
        label: 'Close Tab',
        disabled: tab.isPinned || workspaceTabsStore.tabs.length <= 1,
        onSelect: () => {
          const nextTab = workspaceTabsStore.closeTab(tab.tabId, chartStore.buildScratchpadProject());
          if (nextTab?.projectSnapshot) {
            chartStore.hydrateFromTabSnapshot(nextTab.projectSnapshot, nextTab.sessionState.selectedChordId);
            uiStore.setActiveView(nextTab.sessionState.viewMode);
          }
        }
      },
      {
        id: 'tab-close-others',
        label: 'Close Other Tabs',
        disabled: workspaceTabsStore.tabs.length <= 1,
        onSelect: () => {
          const nextTab = workspaceTabsStore.closeOtherTabs(tab.tabId);
          if (nextTab?.projectSnapshot) {
            chartStore.hydrateFromTabSnapshot(nextTab.projectSnapshot, nextTab.sessionState.selectedChordId);
            uiStore.setActiveView(nextTab.sessionState.viewMode);
          }
        }
      }
    ];
    contextMenuStore.openFromEvent(e, items, tab.title);
  }

  function handleCloseTab(e: MouseEvent, tabId: string) {
    e.stopPropagation();
    const nextTab = workspaceTabsStore.closeTab(tabId, chartStore.buildScratchpadProject());
    if (nextTab?.projectSnapshot) {
      chartStore.hydrateFromTabSnapshot(nextTab.projectSnapshot, nextTab.sessionState.selectedChordId);
      uiStore.setActiveView(nextTab.sessionState.viewMode);
    }
  }

  function handleTuningChange(e: Event) {
    const target = e.currentTarget as HTMLSelectElement;
    chartStore.setTuningPreset(target.value as TuningPresetId);
  }

  function handleWindowClick(e: MouseEvent) {
    if (menuOpen && menuContainerEl && !menuContainerEl.contains(e.target as Node)) {
      menuOpen = false;
    }
    if (themeMenuOpen && themeContainerEl && !themeContainerEl.contains(e.target as Node)) {
      themeMenuOpen = false;
    }
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      if (menuOpen) menuOpen = false;
      if (themeMenuOpen) themeMenuOpen = false;
    }
  }
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

<div class="toolbar">
  <div class="toolbar-group toolbar-left">
    <button
      type="button"
      class="icon-btn"
      aria-label={uiStore.sidebarOpen ? 'Collapse library sidebar' : 'Expand library sidebar'}
      aria-expanded={uiStore.sidebarOpen}
      aria-controls="library-sidebar"
      onclick={() => uiStore.toggleSidebar()}
    >
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </svg>
    </button>

    <span class="brand-name">LUCILLE</span>

    <div class="hud-tabs" role="tablist" aria-label="Open chord charts">
      {#each workspaceTabsStore.tabs as tab (tab.tabId)}
        <div class={['hud-tab-wrap', workspaceTabsStore.activeTabId === tab.tabId && 'is-active']}>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceTabsStore.activeTabId === tab.tabId}
            class="hud-tab-btn"
            title="Click to switch · Double-click active tab to edit details · Right-click for options"
            onclick={() => activateTab(tab)}
            oncontextmenu={(e) => handleTabContextMenu(e, tab)}
            ondblclick={() => {
              activateTab(tab);
              uiStore.openEditProjectModal();
            }}
          >
            <span class="hud-tab-title">{tab.title}</span>
          </button>
          {#if !tab.isPinned && workspaceTabsStore.tabs.length > 1}
            <button
              type="button"
              class="hud-tab-close"
              aria-label={`Close ${tab.title}`}
              onclick={(e) => handleCloseTab(e, tab.tabId)}
            >
              ×
            </button>
          {/if}
        </div>
      {/each}

      <button
        type="button"
        class="hud-tab-add"
        aria-label="New chart tab"
        title="New chart tab"
        onclick={handleNewBlankTab}
      >
        +
      </button>
    </div>
  </div>

  <button
    type="button"
    class={['search-trigger', uiStore.searchOpen && 'is-active']}
    data-tour="chord-search"
    aria-expanded={uiStore.searchOpen}
    onclick={() => uiStore.toggleSearch()}
  >
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
    <span class="search-placeholder">{i18nStore.t('searchPlaceholder')}</span>
    <kbd class="kbd-hint">⌘K</kbd>
  </button>

  <div class="toolbar-right">
    <div bind:this={viewSwitcherEl} class="view-switcher" role="group" aria-label="Workspace view mode">
      {#if viewPillReady}
        <span
          class="view-glide-pill"
          aria-hidden="true"
          style={`width: ${viewPillWidth}px; transform: translateX(${viewPillLeft}px);`}
        ></span>
      {/if}
      {#each VIEW_MODES as mode (mode.id)}
        <button
          type="button"
          class={['view-pill', uiStore.activeView === mode.id && 'is-active']}
          aria-pressed={uiStore.activeView === mode.id}
          onclick={() => uiStore.setActiveView(mode.id)}
        >
          {mode.label}
        </button>
      {/each}
    </div>

    <div class="toolbar-group toolbar-actions">
    <button
      type="button"
      class={['tool-btn', uiStore.tunerOpen && 'is-active']}
      aria-pressed={uiStore.tunerOpen}
      onclick={() => uiStore.openTuner()}
    >
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="22" />
      </svg>
      <span class="tuner-label">{i18nStore.t('tuner')}</span>
    </button>

    <div bind:this={themeContainerEl} class="menu-anchor" data-tour="theme-switcher">
      <button
        type="button"
        class={['tool-btn', 'theme-icon-btn', themeMenuOpen && 'is-active']}
        aria-haspopup="menu"
        aria-expanded={themeMenuOpen}
        aria-label="Select color theme"
        title="Color Theme & Glass"
        onclick={() => {
          themeMenuOpen = !themeMenuOpen;
          if (themeMenuOpen) menuOpen = false;
        }}
      >
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
        </svg>
      </button>

      {#if themeMenuOpen}
        <div class="theme-menu-popover" role="menu" aria-label="Select color theme">
          <div class="theme-popover-title">SELECT COLOR THEME</div>

          <div class="theme-glass-row">
            <span class="theme-glass-label">Glass</span>
            <button
              type="button"
              role="switch"
              aria-checked={uiStore.glassEnabled}
              aria-label="Toggle Glass"
              class={['glass-toggle-track', uiStore.glassEnabled && 'is-on']}
              onclick={() => uiStore.toggleGlass()}
            >
              <span class="glass-toggle-thumb"></span>
            </button>
          </div>

          <div class="theme-popover-divider"></div>

          <div class="theme-options-list">
            {#each THEMES as t (t.id)}
              <button
                type="button"
                role="menuitemradio"
                aria-checked={uiStore.theme === t.id}
                class={['theme-option-row', uiStore.theme === t.id && 'is-selected']}
                onclick={() => {
                  uiStore.setTheme(t.id);
                  themeMenuOpen = false;
                }}
              >
                <span class="theme-check" aria-hidden="true">{uiStore.theme === t.id ? '✓' : ''}</span>
                <span class="theme-name">{t.label}</span>
                <span class="theme-scheme">{t.scheme}</span>
              </button>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    <div bind:this={menuContainerEl} class="menu-anchor">
      <button
        type="button"
        class={['tool-btn', menuOpen && 'is-active']}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onclick={() => {
          menuOpen = !menuOpen;
          if (menuOpen) themeMenuOpen = false;
        }}
      >
        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
        <span>Menu</span>
      </button>

      {#if menuOpen}
        <div class="hud-menu-popover" role="menu" aria-label="Workspace tools and preferences">
          <div class="menu-section">
            <div class="menu-section-label">Workspace &amp; Tools</div>
            <div class="menu-tile-grid">
              <button
                type="button"
                role="menuitem"
                class="menu-tile"
                onclick={() => {
                  uiStore.openNewProjectModal();
                  menuOpen = false;
                }}
              >
                <span class="tile-title">+ New Project</span>
                <span class="tile-sub">Blank / Template</span>
              </button>

              <button
                type="button"
                role="menuitem"
                class={['menu-tile', uiStore.inspectorTab === 'theory' && 'is-active']}
                onclick={() => {
                  uiStore.setInspectorTab('theory');
                  menuOpen = false;
                }}
              >
                <span class="tile-title">{i18nStore.t('harmony')}</span>
                <span class="tile-sub">{uiStore.inspectorTab === 'theory' ? 'Open' : 'Arpeggios'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                class={['menu-tile', uiStore.inspectorTab === 'parser' && 'is-active']}
                data-tour="parser-drawer"
                onclick={() => {
                  uiStore.setInspectorTab('parser');
                  menuOpen = false;
                }}
              >
                <span class="tile-title">{i18nStore.t('parser')}</span>
                <span class="tile-sub">{uiStore.inspectorTab === 'parser' ? 'Open' : 'Transcript'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                class={['menu-tile', uiStore.workspaceSurface === 'library' && 'is-active']}
                onclick={() => {
                  uiStore.setWorkspaceSurface(uiStore.workspaceSurface === 'library' ? 'editor' : 'library');
                  menuOpen = false;
                }}
              >
                <span class="tile-title">{i18nStore.t('library')}</span>
                <span class="tile-sub">{uiStore.workspaceSurface === 'library' ? 'Active' : 'Charts'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                class={['menu-tile', uiStore.focusMode && 'is-active']}
                onclick={() => {
                  uiStore.toggleFocusMode();
                  menuOpen = false;
                }}
              >
                <span class="tile-title">Focus Mode</span>
                <span class="tile-sub">⇧⌘F</span>
              </button>
            </div>

            <button
              type="button"
              role="menuitem"
              class="menu-export-btn"
              onclick={() => {
                uiStore.openImportExport();
                menuOpen = false;
              }}
            >
              <span>{i18nStore.t('exportBtn')}</span>
              <span class="menu-hint">JSON · PNG · PDF</span>
            </button>
          </div>

          <div class="menu-card">
            <div class="menu-section-label">Instrument &amp; Locale</div>

            <div class="menu-control-row">
              <label for="tuning-select" class="menu-control-label">Tuning</label>
              <div class="menu-tuning-group">
                <select
                  id="tuning-select"
                  class="menu-select menu-tuning-select"
                  value={chartStore.project.settings.tuningPreset}
                  onchange={handleTuningChange}
                >
                  {#each TUNING_PRESETS as preset (preset.id)}
                    <option value={preset.id}>{preset.shortLabel}</option>
                  {/each}
                </select>
                <button
                  type="button"
                  class="menu-mini-btn"
                  aria-label="Tuning and voice-leading options"
                  title="Tuning & voice-leading options"
                  onclick={() => {
                    chartStore.openTuningModal();
                    menuOpen = false;
                  }}
                >
                  ⚙
                </button>
              </div>
            </div>

            <div class="menu-dual-row">
              <div class="menu-dual-field" data-tour="locale-switcher">
                <label for="locale-select" class="menu-sub-label">Language</label>
                <select
                  id="locale-select"
                  class="menu-select"
                  value={i18nStore.locale}
                  onchange={(e) =>
                    i18nStore.setLocale((e.currentTarget as HTMLSelectElement).value as AppLocale)
                  }
                >
                  {#each LOCALE_OPTIONS as loc (loc.id)}
                    <option value={loc.id}>{loc.label}</option>
                  {/each}
                </select>
              </div>

              <div class="menu-dual-field">
                <label for="notation-select" class="menu-sub-label">Notes</label>
                <select
                  id="notation-select"
                  class="menu-select"
                  value={i18nStore.notationSystem}
                  onchange={(e) =>
                    i18nStore.setNotationSystem((e.currentTarget as HTMLSelectElement).value as NotationSystem)
                  }
                >
                  <option value="anglo">C D E</option>
                  <option value="solfege">Do Ré Mi</option>
                  <option value="german">C D H / B</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            role="menuitem"
            class="menu-footer-btn"
            onclick={() => {
              onboardingStore.restartTour();
              menuOpen = false;
            }}
          >
            <span>Beginner Tour</span>
            <span class="menu-hint">?</span>
          </button>
        </div>
      {/if}
    </div>
    </div>
  </div>
</div>

<style>
  .toolbar {
    position: relative;
    z-index: 40;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(240px, 400px) minmax(0, 1fr);
    grid-template-areas: 'left search right';
    align-items: center;
    gap: var(--space-2) var(--space-4);
    min-block-size: var(--toolbar-height);
    padding-inline: var(--space-4);
    padding-block: var(--space-2);
    background-color: var(--surface-panel);
    border-block-end: 1px solid var(--border-subtle);
  }

  .toolbar-group {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-inline-size: 0;
  }

  .toolbar-left {
    grid-area: left;
    justify-self: stretch;
    min-inline-size: 0;
  }

  .search-trigger {
    grid-area: search;
    justify-self: stretch;
  }

  .toolbar-right {
    grid-area: right;
    justify-self: end;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-inline-size: 0;
  }

  .view-switcher {
    grid-area: views;
  }

  .toolbar-actions {
    grid-area: actions;
    flex-shrink: 0;
  }

  .brand-name {
    padding-inline: var(--space-1) var(--space-2);
    font-size: 0.82rem;
    font-weight: 700;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--text-primary);
    white-space: nowrap;
  }

  .hud-tabs {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-inline-start: var(--space-3);
    border-inline-start: 1px solid var(--border-subtle);
    overflow-x: auto;
    min-inline-size: 0;
    flex: 1;
  }

  .hud-tab-wrap {
    display: inline-flex;
    align-items: center;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .hud-tab-wrap:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .hud-tab-wrap.is-active {
    background: linear-gradient(
      180deg,
      var(--chrome-top, rgba(255, 255, 255, 0.16)) 0%,
      var(--surface-card) 48%,
      var(--chrome-bot, rgba(0, 0, 0, 0.06)) 100%
    );
    border-color: var(--border-strong);
    box-shadow: inset 0 1px 0 var(--chrome-top, rgba(255, 255, 255, 0.16));
    color: var(--text-primary);
  }

  .hud-tab-btn {
    padding: 4px 8px;
    border: 0;
    background: transparent;
    font-size: var(--text-meta);
    font-weight: 500;
    max-inline-size: 160px;
  }

  .hud-tab-wrap.is-active .hud-tab-btn {
    font-weight: 600;
  }

  .hud-tab-title {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .hud-tab-close {
    padding: 2px 6px 2px 0;
    border: 0;
    background: transparent;
    color: var(--text-muted);
    font-size: 0.85rem;
    line-height: 1;
  }

  .hud-tab-close:hover {
    color: var(--text-primary);
  }

  .hud-tab-add {
    min-inline-size: 24px;
    min-block-size: 24px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-muted);
    font-size: 0.95rem;
    flex-shrink: 0;
  }

  .hud-tab-add:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: 32px;
    min-block-size: 32px;
    padding: var(--space-1);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    flex-shrink: 0;
  }

  .icon-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .search-trigger {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    inline-size: 100%;
    min-block-size: 33px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    color: var(--text-muted);
    font-size: var(--text-meta);
    text-align: start;
  }

  .search-trigger:hover,
  .search-trigger.is-active {
    border-color: var(--color-accent);
    color: var(--text-primary);
  }

  .search-placeholder {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .kbd-hint {
    padding: 1px 6px;
    border: 1px solid var(--border-subtle);
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .view-switcher {
    position: relative;
    display: inline-flex;
    padding: 2px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--surface-canvas);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.2);
  }

  .view-glide-pill {
    position: absolute;
    inset-block: 2px;
    inset-inline-start: 0;
    z-index: 0;
    border: 1px solid var(--border-strong);
    border-radius: 5px;
    background: linear-gradient(
      180deg,
      var(--chrome-top, rgba(255, 255, 255, 0.2)) 0%,
      var(--surface-active) 50%,
      var(--chrome-bot, rgba(0, 0, 0, 0.06)) 100%
    );
    box-shadow: inset 0 1px 0 var(--chrome-top, rgba(255, 255, 255, 0.2)), 0 1px 3px rgba(0, 0, 0, 0.2);
    transition:
      transform 260ms cubic-bezier(0.34, 1.35, 0.64, 1),
      width 260ms cubic-bezier(0.34, 1.35, 0.64, 1);
    pointer-events: none;
  }

  .view-pill {
    position: relative;
    z-index: 1;
    min-block-size: 26px;
    padding-inline: var(--space-2);
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--text-secondary);
    font-size: var(--text-meta);
    font-weight: 500;
    white-space: nowrap;
    transition: color 140ms ease;
  }

  .view-pill:hover {
    color: var(--text-primary);
  }

  .view-pill.is-active {
    color: var(--text-primary);
    font-weight: 600;
  }

  .tool-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: var(--text-meta);
    font-weight: 600;
    white-space: nowrap;
  }

  .tool-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .tool-btn.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--text-primary);
  }

  .theme-icon-btn {
    min-inline-size: 32px;
    padding-inline: 8px;
    justify-content: center;
  }

  .theme-menu-popover {
    position: absolute;
    inset-inline-end: 0;
    inset-block-start: calc(100% + 8px);
    z-index: 60;
    inline-size: 248px;
    padding: 12px 10px 10px;
    border: 1px solid var(--border-strong);
    border-radius: 14px;
    background-color: var(--surface-elevated);
    box-shadow: 0 22px 48px rgba(0, 0, 0, 0.46);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .theme-popover-title {
    padding-inline: 8px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--text-muted);
  }

  .theme-glass-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 8px;
  }

  .theme-glass-label {
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--text-primary);
  }

  .glass-toggle-track {
    position: relative;
    inline-size: 38px;
    block-size: 22px;
    padding: 2px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    display: inline-flex;
    align-items: center;
    transition: background-color 140ms ease, border-color 140ms ease;
  }

  .glass-toggle-track.is-on {
    background-color: var(--color-accent);
    border-color: var(--color-accent);
  }

  .glass-toggle-thumb {
    inline-size: 16px;
    block-size: 16px;
    border-radius: var(--radius-pill);
    background-color: #ffffff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
    transition: transform 140ms ease;
  }

  .glass-toggle-track.is-on .glass-toggle-thumb {
    transform: translateX(16px);
  }

  .theme-popover-divider {
    block-size: 1px;
    margin-inline: 4px;
    background-color: var(--border-subtle);
  }

  .theme-options-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .theme-option-row {
    display: grid;
    grid-template-columns: 18px 1fr auto;
    align-items: center;
    gap: 6px;
    inline-size: 100%;
    padding: 7px 10px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--text-primary);
    font-size: 0.84rem;
    text-align: start;
  }

  .theme-option-row:hover {
    background-color: var(--surface-hover);
  }

  .theme-option-row.is-selected {
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-weight: 600;
  }

  .theme-check {
    font-size: 0.82rem;
    font-weight: 700;
    text-align: center;
  }

  .theme-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .theme-scheme {
    font-size: 0.72rem;
    opacity: 0.72;
  }

  .menu-anchor {
    position: relative;
  }

  .hud-menu-popover {
    position: absolute;
    inset-inline-end: 0;
    inset-block-start: calc(100% + 8px);
    z-index: 60;
    inline-size: 316px;
    padding: var(--space-3);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background-color: var(--surface-elevated);
    box-shadow: 0 20px 44px rgba(0, 0, 0, 0.42);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .menu-section {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .menu-section-label {
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-muted);
  }

  .menu-tile-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }

  .menu-tile {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: 8px 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    text-align: start;
  }

  .menu-tile:hover {
    border-color: var(--border-strong);
    background-color: var(--surface-hover);
  }

  .menu-tile.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
  }

  .tile-title {
    font-size: var(--text-meta);
    font-weight: 600;
    color: var(--text-primary);
  }

  .tile-sub {
    font-size: 0.65rem;
    color: var(--text-muted);
  }

  .menu-export-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    inline-size: 100%;
    padding: 7px 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: var(--text-meta);
    font-weight: 500;
  }

  .menu-export-btn:hover {
    border-color: var(--border-strong);
    background-color: var(--surface-hover);
  }

  .menu-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-panel);
  }

  .menu-hint {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .menu-control-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .menu-control-label {
    font-size: var(--text-meta);
    color: var(--text-secondary);
  }

  .menu-select {
    inline-size: 100%;
    min-block-size: 28px;
    padding-inline: 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: var(--text-micro);
  }

  .menu-tuning-group {
    display: inline-flex;
    align-items: center;
    inline-size: 152px;
    gap: 4px;
  }

  .menu-tuning-select {
    flex: 1;
    min-inline-size: 0;
  }

  .menu-mini-btn {
    min-inline-size: 28px;
    min-block-size: 28px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    flex-shrink: 0;
  }

  .menu-mini-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .menu-dual-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    padding-block-start: 2px;
  }

  .menu-dual-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .menu-sub-label {
    font-size: 0.65rem;
    color: var(--text-muted);
  }

  .menu-footer-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    inline-size: 100%;
    padding: 5px 6px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-muted);
    font-size: var(--text-micro);
  }

  .menu-footer-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  @media (max-width: 1439px) {
    .toolbar {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'left actions'
        'search views';
      gap: 8px var(--space-3);
      padding-block: 8px;
    }

    .toolbar-right {
      display: contents;
    }

    .toolbar-actions {
      justify-self: end;
    }

    .view-switcher {
      justify-self: end;
    }
  }

  @media (max-width: 780px) {
    .toolbar {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'left actions'
        'search search'
        'views views';
      padding-inline: var(--space-3);
    }

    .brand-name {
      display: none;
    }

    .hud-tabs {
      padding-inline-start: 0;
      border-inline-start: 0;
    }

    .view-switcher {
      justify-self: center;
      max-inline-size: 100%;
      overflow-x: auto;
    }
  }

  @media (max-width: 480px) {
    .tuner-label,
    .kbd-hint {
      display: none;
    }
  }
</style>
