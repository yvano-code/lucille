<script lang="ts">
  import { onboardingStore } from '../../stores/onboardingStore.svelte';

  let targetRect = $state<DOMRect | null>(null);

  function measureTarget() {
    if (!onboardingStore.isActive || typeof document === 'undefined') {
      targetRect = null;
      return;
    }
    const el = document.querySelector(onboardingStore.currentStep.selector);
    targetRect = el ? el.getBoundingClientRect() : null;
  }

  $effect(() => {
    void onboardingStore.stepIndex;
    void onboardingStore.isActive;
    measureTarget();
  });

  function handleKeydown(e: KeyboardEvent) {
    if (!onboardingStore.isActive) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onboardingStore.skipTour();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onboardingStore.nextStep();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onboardingStore.prevStep();
    }
  }

  const tooltipStyle = $derived.by(() => {
    if (!targetRect || typeof window === 'undefined' || window.innerWidth < 640) {
      return '';
    }
    const placeAbove = targetRect.bottom + 210 > window.innerHeight;
    const top = placeAbove
      ? Math.max(16, targetRect.top - 190)
      : Math.min(window.innerHeight - 210, targetRect.bottom + 12);
    const left = Math.max(16, Math.min(window.innerWidth - 356, targetRect.left));
    return `top: ${Math.round(top)}px; left: ${Math.round(left)}px;`;
  });
</script>

<svelte:window onresize={measureTarget} onscroll={measureTarget} onkeydown={handleKeydown} />

{#if onboardingStore.isActive}
  <div class="tour-backdrop" role="dialog" aria-modal="true" aria-labelledby="tour-step-title">
    {#if targetRect}
      <div
        class="spotlight-ring"
        style={`top:${targetRect.top - 4}px;left:${targetRect.left - 4}px;width:${targetRect.width + 8}px;height:${targetRect.height + 8}px;`}
        aria-hidden="true"
      ></div>
    {/if}

    <div class="tour-tooltip" style={tooltipStyle}>
      <div class="tour-meta" aria-live="polite">
        Step {onboardingStore.stepIndex + 1} of {onboardingStore.totalSteps}
      </div>
      <h2 id="tour-step-title" class="tour-title">{onboardingStore.currentStep.title}</h2>
      <p class="tour-body">{onboardingStore.currentStep.body}</p>

      <div class="tour-actions">
        <button type="button" class="skip-btn" onclick={() => onboardingStore.skipTour()}>
          Skip Tour
        </button>

        <div class="nav-btns">
          <button
            type="button"
            class="step-btn"
            disabled={onboardingStore.stepIndex === 0}
            onclick={() => onboardingStore.prevStep()}
          >
            Back
          </button>
          <button
            type="button"
            class="next-btn"
            onclick={() => onboardingStore.nextStep()}
          >
            {onboardingStore.stepIndex === onboardingStore.totalSteps - 1 ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .tour-backdrop {
    position: fixed;
    inset: 0;
    z-index: 80;
    background-color: rgba(0, 0, 0, 0.42);
  }

  .spotlight-ring {
    position: fixed;
    border-radius: var(--radius-md);
    border: 2px solid var(--color-accent);
    box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.35);
    pointer-events: none;
  }

  .tour-tooltip {
    position: fixed;
    inset-block-start: 50%;
    inset-inline-start: 50%;
    transform: translate(-50%, -50%);
    inline-size: min(340px, calc(100dvw - 32px));
    padding: var(--space-4);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .tour-tooltip[style*='top:'] {
    transform: none;
  }

  .tour-meta {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--color-accent);
    font-weight: 700;
  }

  .tour-title {
    font-size: var(--text-section);
    font-weight: 700;
  }

  .tour-body {
    font-size: var(--text-meta);
    color: var(--text-secondary);
    line-height: 1.45;
  }

  .tour-actions {
    margin-block-start: var(--space-2);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .nav-btns {
    display: inline-flex;
    gap: var(--space-2);
  }

  .skip-btn {
    border: 0;
    background: transparent;
    padding: 4px;
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .step-btn {
    min-block-size: 30px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
  }

  .next-btn {
    min-block-size: 30px;
    padding-inline: var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }
</style>
