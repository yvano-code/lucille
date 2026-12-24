import { audioStore } from './audioStore.svelte';
import { chartStore } from './chartStore.svelte';
import type { ChordCardItem } from '../types/schema';

export interface ChordPickerRequest {
  currentSymbol: string;
  titleLabel?: string;
  anchorX?: number;
  anchorY?: number;
  onSelect: (nextSymbol: string) => void;
}

function createChordPickerStore() {
  let active = $state<ChordPickerRequest | null>(null);

  function open(request: ChordPickerRequest) {
    active = request;
  }

  function openForChartChord(
    chord: ChordCardItem,
    event?: MouseEvent | PointerEvent | { clientX?: number; clientY?: number },
    titleLabel?: string
  ) {
    chartStore.selectChord(chord.id);
    open({
      currentSymbol: chord.symbol,
      titleLabel: titleLabel ?? `Change Chord · ${chord.symbol}`,
      anchorX: event?.clientX,
      anchorY: event?.clientY,
      onSelect: (nextSymbol: string) => {
        const updated = chartStore.replaceChordSymbol(chord.id, nextSymbol);
        if (updated) {
          audioStore.triggerPreviewChord(
            updated.id,
            updated.voicing,
            chartStore.project.settings.tuning
          );
        }
      }
    });
  }

  function close() {
    active = null;
  }

  return {
    get active() { return active; },
    get isOpen() { return active !== null; },
    open,
    openForChartChord,
    close
  };
}

export const chordPickerStore = createChordPickerStore();
