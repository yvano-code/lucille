export type ContextMenuEntry =
  | { type: 'divider' }
  | { type: 'label'; label: string }
  | {
      type?: 'item';
      id: string;
      label: string;
      shortcut?: string;
      checked?: boolean;
      disabled?: boolean;
      danger?: boolean;
      onSelect: () => void;
    };

function createContextMenuStore() {
  let isOpen = $state(false);
  let x = $state(0);
  let y = $state(0);
  let header = $state<string | undefined>(undefined);
  let entries = $state<ContextMenuEntry[]>([]);

  function openAt(clientX: number, clientY: number, items: ContextMenuEntry[], title?: string) {
    x = clientX;
    y = clientY;
    entries = items;
    header = title;
    isOpen = true;
  }

  function openFromEvent(e: MouseEvent, items: ContextMenuEntry[], title?: string) {
    e.preventDefault();
    e.stopPropagation();
    openAt(e.clientX, e.clientY, items, title);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    entries = [];
    header = undefined;
  }

  return {
    get isOpen() { return isOpen; },
    get x() { return x; },
    get y() { return y; },
    get header() { return header; },
    get entries() { return entries; },
    openAt,
    openFromEvent,
    close
  };
}

export const contextMenuStore = createContextMenuStore();
