<script lang="ts">
  import { contextMenuStore, type ContextMenuEntry } from '../../stores/contextMenuStore.svelte';

  let menuEl: HTMLDivElement | undefined = $state();
  let clampedLeft = $state(0);
  let clampedTop = $state(0);
  let activeIndex = $state(-1);

  const actionableIndices = $derived.by(() => {
    const out: number[] = [];
    contextMenuStore.entries.forEach((entry, idx) => {
      if ((!entry.type || entry.type === 'item') && !entry.disabled) {
        out.push(idx);
      }
    });
    return out;
  });

  function clampPosition() {
    if (!menuEl || typeof window === 'undefined') return;
    const rect = menuEl.getBoundingClientRect();
    const pad = 10;
    const maxLeft = Math.max(pad, window.innerWidth - rect.width - pad);
    const maxTop = Math.max(pad, window.innerHeight - rect.height - pad);
    clampedLeft = Math.min(Math.max(pad, contextMenuStore.x), maxLeft);
    clampedTop = Math.min(Math.max(pad, contextMenuStore.y), maxTop);
  }

  $effect(() => {
    if (contextMenuStore.isOpen) {
      clampedLeft = contextMenuStore.x;
      clampedTop = contextMenuStore.y;
      activeIndex = -1;
      queueMicrotask(() => {
        clampPosition();
        menuEl?.focus();
      });
    }
  });

  function invokeEntry(entry: ContextMenuEntry) {
    if (entry.type === 'divider' || entry.type === 'label' || entry.disabled) return;
    const fn = entry.onSelect;
    contextMenuStore.close();
    fn();
  }

  function handleWindowPointerDown(e: PointerEvent) {
    if (!contextMenuStore.isOpen) return;
    if (menuEl && !menuEl.contains(e.target as Node)) {
      contextMenuStore.close();
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!contextMenuStore.isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      contextMenuStore.close();
      return;
    }

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      if (actionableIndices.length === 0) return;
      const curPos = actionableIndices.indexOf(activeIndex);
      if (e.key === 'ArrowDown') {
        activeIndex = actionableIndices[(curPos + 1) % actionableIndices.length];
      } else {
        activeIndex =
          curPos <= 0
            ? actionableIndices[actionableIndices.length - 1]
            : actionableIndices[curPos - 1];
      }
      return;
    }

    if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      e.stopPropagation();
      const entry = contextMenuStore.entries[activeIndex];
      if (entry) invokeEntry(entry);
    }
  }
</script>

<svelte:window
  onpointerdown={handleWindowPointerDown}
  onkeydown={handleKeydown}
  onresize={() => contextMenuStore.close()}
/>

{#if contextMenuStore.isOpen}
  <div
    bind:this={menuEl}
    class="context-menu"
    role="menu"
    tabindex="-1"
    aria-label={contextMenuStore.header ?? 'Context menu'}
    style={`left: ${clampedLeft}px; top: ${clampedTop}px;`}
  >
    {#if contextMenuStore.header}
      <div class="ctx-header">{contextMenuStore.header}</div>
    {/if}

    {#each contextMenuStore.entries as entry, idx (`ctx-${idx}`)}
      {#if entry.type === 'divider'}
        <div class="ctx-divider" role="separator"></div>
      {:else if entry.type === 'label'}
        <div class="ctx-section-label">{entry.label}</div>
      {:else}
        <button
          type="button"
          role="menuitem"
          disabled={entry.disabled}
          class={[
            'ctx-item',
            entry.danger && 'is-danger',
            entry.checked && 'is-checked',
            activeIndex === idx && 'is-kbd-focus'
          ]}
          onpointerenter={() => (activeIndex = idx)}
          onclick={() => invokeEntry(entry)}
        >
          <span class="ctx-check" aria-hidden="true">
            {entry.checked === true ? '✓' : ''}
          </span>
          <span class="ctx-label">{entry.label}</span>
          {#if entry.shortcut}
            <span class="ctx-shortcut">{entry.shortcut}</span>
          {/if}
        </button>
      {/if}
    {/each}
  </div>
{/if}

<style>
  .context-menu {
    position: fixed;
    z-index: 1200;
    min-inline-size: 224px;
    max-inline-size: 290px;
    max-block-size: min(74dvh, 520px);
    overflow-y: auto;
    padding: 6px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    background-color: var(--surface-elevated);
    box-shadow: inset 0 1px 0 var(--chrome-top, rgba(255, 255, 255, 0.14)), 0 18px 42px rgba(0, 0, 0, 0.44);
    outline: none;
    animation: ctxPop 120ms cubic-bezier(0.2, 0.9, 0.3, 1);
  }

  :global(:root[data-glass='true']) .context-menu {
    background-color: var(--glass-elevated-bg, var(--surface-elevated));
    backdrop-filter: blur(22px) saturate(165%);
    -webkit-backdrop-filter: blur(22px) saturate(165%);
  }

  @keyframes ctxPop {
    from {
      opacity: 0;
      transform: scale(0.97) translateY(-3px);
    }
    to {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }

  .ctx-header {
    padding: 5px 10px 6px;
    border-block-end: 1px solid var(--border-subtle);
    margin-block-end: 4px;
    font-size: var(--text-micro);
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ctx-section-label {
    padding: 6px 10px 3px;
    font-size: var(--text-micro);
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .ctx-divider {
    block-size: 1px;
    margin: 4px 6px;
    background-color: var(--border-subtle);
  }

  .ctx-item {
    display: flex;
    align-items: center;
    gap: 8px;
    inline-size: 100%;
    min-block-size: 30px;
    padding: 4px 10px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--text-primary);
    font-size: var(--text-meta);
    text-align: start;
  }

  .ctx-item:hover:not(:disabled),
  .ctx-item.is-kbd-focus:not(:disabled) {
    background-color: var(--surface-active);
  }

  .ctx-item.is-checked {
    color: var(--color-accent);
    font-weight: 600;
  }

  .ctx-item.is-danger {
    color: #ef6b6b;
  }

  .ctx-item.is-danger:hover:not(:disabled),
  .ctx-item.is-danger.is-kbd-focus:not(:disabled) {
    background-color: rgba(239, 107, 107, 0.14);
  }

  .ctx-check {
    inline-size: 14px;
    flex-shrink: 0;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--color-accent);
  }

  .ctx-label {
    flex: 1;
    min-inline-size: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ctx-shortcut {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
    flex-shrink: 0;
  }
</style>
