import { audioStore } from '../stores/audioStore.svelte';
import { chartStore } from '../stores/chartStore.svelte';
import { chordPickerStore } from '../stores/chordPickerStore.svelte';
import { contextMenuStore, type ContextMenuEntry } from '../stores/contextMenuStore.svelte';
import { uiStore } from '../stores/uiStore.svelte';
import type { ChordCardItem } from '../types/schema';

export function openChordContextMenu(
  e: MouseEvent,
  chord: ChordCardItem,
  sectionId: string,
  tuning: string[],
  options?: { onStartEditSymbol?: () => void }
) {
  const section = chartStore.project.sections.find((s) => s.id === sectionId);
  const chordIdx = section ? section.chords.findIndex((c) => c.id === chord.id) : -1;
  const chordCount = section?.chords.length ?? 0;
  const otherSections = chartStore.project.sections.filter((s) => s.id !== sectionId);

  const items: ContextMenuEntry[] = [
    {
      id: 'audition',
      label: `Audition ${chord.symbol}`,
      onSelect: () => {
        chartStore.selectChord(chord.id);
        audioStore.triggerPreviewChord(chord.id, chord.voicing, tuning);
      }
    },
    {
      id: 'play-from',
      label: `Play From ${chord.symbol}`,
      onSelect: () => {
        chartStore.selectChord(chord.id);
        audioStore.playFromChord(
          chord.id,
          () => chartStore.allChords,
          () => chartStore.project.meta.bpm,
          () => chartStore.project.settings.tuning
        );
      }
    },
    { type: 'divider' }
  ];

  items.push({
    id: 'pick-chord',
    label: `Change Chord (${chord.symbol})…`,
    onSelect: () => chordPickerStore.openForChartChord(chord, e)
  });

  if (options?.onStartEditSymbol) {
    items.push({
      id: 'edit-symbol',
      label: 'Rename Symbol Inline…',
      onSelect: options.onStartEditSymbol
    });
  }

  items.push(
    {
      id: 'insert-before',
      label: 'Insert Chord Before…',
      onSelect: () => {
        uiStore.requestAddChord(sectionId, Math.max(0, chordIdx));
      }
    },
    {
      id: 'insert-after',
      label: 'Insert Chord After…',
      onSelect: () => {
        uiStore.requestAddChord(sectionId, chordIdx >= 0 ? chordIdx + 1 : undefined);
      }
    },
    {
      id: 'duplicate',
      label: 'Duplicate Chord',
      onSelect: () => chartStore.duplicateChord(chord.id)
    },
    { type: 'divider' },
    {
      id: 'prev-voicing',
      label: 'Previous Voicing',
      disabled: chord.voicings.length <= 1,
      onSelect: () => chartStore.cycleVoicing(chord.id, -1)
    },
    {
      id: 'next-voicing',
      label: 'Next Voicing',
      disabled: chord.voicings.length <= 1,
      onSelect: () => chartStore.cycleVoicing(chord.id, 1)
    },
    {
      id: 'toggle-pin',
      label: chord.pinnedVoicing ? 'Unlock Voicing' : 'Lock Voicing',
      checked: chord.pinnedVoicing,
      onSelect: () => chartStore.togglePinVoicing(chord.id)
    },
    {
      id: 'inspect-theory',
      label: 'Inspect Arpeggios & Scales',
      onSelect: () => {
        chartStore.selectChord(chord.id);
        if (uiStore.inspectorTab !== 'theory') {
          uiStore.setInspectorTab('theory');
        }
      }
    },
    { type: 'divider' },
    {
      id: 'move-left',
      label: 'Move Left',
      disabled: chordIdx <= 0,
      onSelect: () => chartStore.shiftChord(sectionId, chord.id, -1)
    },
    {
      id: 'move-right',
      label: 'Move Right',
      disabled: chordIdx < 0 || chordIdx >= chordCount - 1,
      onSelect: () => chartStore.shiftChord(sectionId, chord.id, 1)
    }
  );

  if (otherSections.length > 0) {
    items.push({ type: 'divider' }, { type: 'label', label: 'Move to Section' });
    for (const sec of otherSections) {
      items.push({
        id: `move-sec-${sec.id}`,
        label: sec.label,
        onSelect: () => chartStore.moveChordToSection(chord.id, sec.id)
      });
    }
  }

  items.push(
    { type: 'divider' },
    {
      id: 'remove',
      label: `Remove ${chord.symbol}`,
      danger: true,
      onSelect: () => chartStore.removeChord(chord.id)
    }
  );

  contextMenuStore.openFromEvent(e, items, `Chord · ${chord.symbol}`);
}
