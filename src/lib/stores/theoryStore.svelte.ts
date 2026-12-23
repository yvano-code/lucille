import {
  buildBarryHarrisTable,
  filterArpeggioPositionsByBox,
  filterPositionsByBox,
  getBarryHarrisBorrowingHints,
  getBoxFretWindow,
  mapArpeggioToFretboard,
  mapScaleToFretboard,
  suggestScalesForChord,
  type ArpeggioTypeId,
  type BarryHarrisVariant,
  type BoxPositionFilter
} from '../engine/theoryEngine';
import { chartStore } from './chartStore.svelte';

function createTheoryStore() {
  let root = $state('Bb');
  let scaleId = $state('bh6dim');
  let bhVariant = $state<BarryHarrisVariant>('bh6dim');
  let boxFilter = $state<BoxPositionFilter>('all');
  let arpeggioType = $state<ArpeggioTypeId>('seventh');
  let showAvoidNotes = $state(false);
  let showOnCards = $state(false);

  const mappedScale = $derived.by(() => {
    const base = mapScaleToFretboard(
      root,
      scaleId,
      chartStore.project.settings.tuning,
      chartStore.selectedChord?.symbol,
      15
    );
    return {
      ...base,
      fretboardPositions: filterPositionsByBox(
        base.fretboardPositions,
        root,
        chartStore.project.settings.tuning,
        boxFilter
      )
    };
  });

  const mappedArpeggio = $derived.by(() => {
    const targetSymbol = chartStore.selectedChord?.symbol ?? `${root}maj7`;
    const base = mapArpeggioToFretboard(
      targetSymbol,
      arpeggioType,
      chartStore.project.settings.tuning,
      15
    );
    return {
      ...base,
      fretWindow: getBoxFretWindow(base.root, chartStore.project.settings.tuning, boxFilter),
      fretboardPositions: filterArpeggioPositionsByBox(
        base.fretboardPositions,
        base.root,
        chartStore.project.settings.tuning,
        boxFilter
      )
    };
  });

  const suggestions = $derived(
    chartStore.selectedChord
      ? suggestScalesForChord(
          chartStore.selectedChord.symbol,
          chartStore.project.theoryContext.keyCenter
        )
      : []
  );

  const barryHarrisTable = $derived(buildBarryHarrisTable(root, bhVariant));
  const borrowingHints = $derived(getBarryHarrisBorrowingHints(root, bhVariant));

  function setRoot(nextRoot: string) {
    root = nextRoot;
  }

  function setScaleId(nextId: string) {
    scaleId = nextId;
    if (
      nextId === 'bh6dim' ||
      nextId === 'bhm6dim' ||
      nextId === 'bh7dim' ||
      nextId === 'bh7b5dim'
    ) {
      bhVariant = nextId;
    }
  }

  function setBoxFilter(box: BoxPositionFilter) {
    boxFilter = box;
  }

  function setArpeggioType(type: ArpeggioTypeId) {
    arpeggioType = type;
  }

  function applySuggestion(suggestedRoot: string, suggestedScaleId: string) {
    root = suggestedRoot;
    setScaleId(suggestedScaleId);
  }

  function setBhVariant(variant: BarryHarrisVariant) {
    bhVariant = variant;
    scaleId = variant;
  }

  function toggleAvoidNotes() {
    showAvoidNotes = !showAvoidNotes;
  }

  function toggleShowOnCards() {
    showOnCards = !showOnCards;
  }

  return {
    get root() { return root; },
    get scaleId() { return scaleId; },
    get bhVariant() { return bhVariant; },
    get boxFilter() { return boxFilter; },
    get arpeggioType() { return arpeggioType; },
    get showAvoidNotes() { return showAvoidNotes; },
    get showOnCards() { return showOnCards; },
    get mappedScale() { return mappedScale; },
    get mappedArpeggio() { return mappedArpeggio; },
    get suggestions() { return suggestions; },
    get barryHarrisTable() { return barryHarrisTable; },
    get borrowingHints() { return borrowingHints; },
    setRoot,
    setScaleId,
    setBoxFilter,
    setArpeggioType,
    applySuggestion,
    setBhVariant,
    toggleAvoidNotes,
    toggleShowOnCards
  };
}

export const theoryStore = createTheoryStore();
