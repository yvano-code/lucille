import { downloadTextFile, serializeChartJson, slugifyFilename } from '../engine/jsonExport';
import { storageAdapter } from '../engine/storageAdapter';
import { chartStore } from '../stores/chartStore.svelte';
import { contextMenuStore, type ContextMenuEntry } from '../stores/contextMenuStore.svelte';
import { libraryStore } from '../stores/libraryStore.svelte';
import { uiStore } from '../stores/uiStore.svelte';
import type { ProjectMetadata } from '../types/schema';

export function openProjectContextMenu(
  e: MouseEvent,
  proj: ProjectMetadata,
  options?: { onStartRename?: () => void }
) {
  const items: ContextMenuEntry[] = [
    {
      id: 'proj-open',
      label: 'Open & Continue',
      onSelect: async () => {
        await chartStore.loadProjectById(proj.id);
        uiStore.setWorkspaceSurface('editor');
      }
    },
    {
      id: 'proj-edit-info',
      label: 'Project Details, Key & Tags…',
      onSelect: async () => {
        await chartStore.loadProjectById(proj.id);
        uiStore.setWorkspaceSurface('editor');
        uiStore.openEditProjectModal();
      }
    }
  ];

  if (options?.onStartRename) {
    items.push({
      id: 'proj-rename',
      label: 'Rename Project…',
      onSelect: options.onStartRename
    });
  }

  items.push(
    {
      id: 'proj-pin',
      label: proj.pinned ? 'Unpin from Top' : 'Pin to Top',
      checked: proj.pinned,
      onSelect: () => libraryStore.togglePin(proj.id)
    },
    {
      id: 'proj-duplicate',
      label: 'Duplicate Project',
      onSelect: async () => {
        const copyId = await libraryStore.duplicateProject(proj.id);
        if (copyId) {
          await chartStore.loadProjectById(copyId);
          uiStore.setWorkspaceSurface('editor');
        }
      }
    },
    {
      id: 'proj-export',
      label: 'Export JSON…',
      onSelect: async () => {
        const chart = await storageAdapter.loadChart(proj.id);
        if (!chart) return;
        downloadTextFile(`${slugifyFilename(proj.title)}.lucille.json`, serializeChartJson(chart));
      }
    },
    { type: 'divider' },
    { type: 'label', label: 'Move to Collection' },
    {
      id: 'proj-folder-none',
      label: 'Unfiled',
      checked: proj.folderId === null,
      onSelect: () => libraryStore.moveToFolder(proj.id, null)
    },
    ...libraryStore.folders.map((folder) => ({
      id: `proj-folder-${folder.id}`,
      label: folder.name,
      checked: proj.folderId === folder.id,
      onSelect: () => libraryStore.moveToFolder(proj.id, folder.id)
    })),
    { type: 'divider' },
    {
      id: 'proj-delete',
      label: 'Delete Project',
      danger: true,
      onSelect: async () => {
        await libraryStore.deleteProject(proj.id);
      }
    }
  );

  contextMenuStore.openFromEvent(e, items, proj.title);
}
