<script lang="ts">
  import { chartStore } from '../../stores/chartStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import StaffNotationRenderer from './StaffNotationRenderer.svelte';
  import TablatureRenderer from './TablatureRenderer.svelte';

  const showStaff = $derived(uiStore.activeView === 'staff' || uiStore.activeView === 'combined_3in1');
  const showTab = $derived(uiStore.activeView === 'tab' || uiStore.activeView === 'combined_3in1');
</script>

{#if showStaff || showTab}
  <div class="multiview-stack">
    {#if showStaff}
      <StaffNotationRenderer
        chords={chartStore.allChords}
        tuning={chartStore.project.settings.tuning}
      />
    {/if}

    {#if showTab}
      <TablatureRenderer
        chords={chartStore.allChords}
        tuning={chartStore.project.settings.tuning}
      />
    {/if}
  </div>
{/if}

<style>
  .multiview-stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
</style>
