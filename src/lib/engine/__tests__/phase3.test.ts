import { describe, expect, it } from 'vitest';
import { serializeChartJson, validateAndParseChartJson } from '../jsonExport';
import { chartStore } from '../../stores/chartStore.svelte';
import { libraryStore } from '../../stores/libraryStore.svelte';

describe('Structured JSON Import / Export (v1 Schema)', () => {
  it('round-trips a full ChartProject with zero data loss and re-hydrates candidate voicings', () => {
    const original = chartStore.project;
    original.sections[0].chords[0].pinnedVoicing = true;
    original.sections[0].chords[0].lyric = 'The falling leaves...';

    const json = serializeChartJson(original);
    const parsed = validateAndParseChartJson(json);

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.chart.schemaVersion).toBe('1.0.0');
    expect(parsed.chart.meta.title).toBe(original.meta.title);
    expect(parsed.chart.settings.tuning).toEqual(original.settings.tuning);
    expect(parsed.chart.sections[0].chords[0].pinnedVoicing).toBe(true);
    expect(parsed.chart.sections[0].chords[0].lyric).toBe('The falling leaves...');
    expect(parsed.chart.sections[0].chords[0].voicings.length).toBeGreaterThan(0);
  });

  it('returns clear validation errors for malformed JSON or invalid schema fields', () => {
    const badSyntax = validateAndParseChartJson('{ bad json');
    expect(badSyntax.ok).toBe(false);

    const badSchema = validateAndParseChartJson(
      JSON.stringify({
        schemaVersion: '2.0.0',
        meta: { title: '' },
        settings: { tuning: ['E2', 'A2'] },
        sections: []
      })
    );
    expect(badSchema.ok).toBe(false);
    if (!badSchema.ok) {
      expect(badSchema.errors.length).toBeGreaterThanOrEqual(4);
    }

    const badFrets = validateAndParseChartJson(
      JSON.stringify({
        schemaVersion: '1.0.0',
        meta: { title: 'Test' },
        settings: { tuning: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
        sections: [
          {
            id: 's1',
            label: 'A',
            chords: [
              {
                symbol: 'Cm7',
                voicing: { frets: [-1, 3, 99, 3, 4, 3], baseFret: 1 }
              }
            ]
          }
        ]
      })
    );
    expect(badFrets.ok).toBe(false);
  });
});

describe('Library Organization (Folders, Tags, Non-Destructive Delete)', () => {
  it('filters by ALL vs ANY tags and preserves charts when deleting a folder', () => {
    libraryStore.setActiveFolder('all');
    libraryStore.clearTagFilters();

    libraryStore.toggleTag('jazz');
    libraryStore.toggleTag('barry-harris');
    // ALL mode: only Bb Major ii-V-I-IV has both #jazz and #barry-harris
    expect(libraryStore.filteredProjects.map((p) => p.id)).toEqual(['proj-bb-major-251']);

    // ANY mode: Autumn Leaves + Bb Major ii-V-I-IV
    libraryStore.toggleTagMatchMode();
    expect(libraryStore.filteredProjects.length).toBeGreaterThanOrEqual(2);

    libraryStore.clearTagFilters();
    libraryStore.toggleTagMatchMode(); // restore 'all'

    // Non-destructive folder delete moves charts to Unfiled (folderId = null)
    const countBefore = libraryStore.projects.length;
    libraryStore.deleteFolder('folder-originals');
    expect(libraryStore.projects.length).toBe(countBefore);
    const bossa = libraryStore.projects.find((p) => p.id === 'proj-bossa-sketch');
    expect(bossa?.folderId).toBeNull();
  });
});
