import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  deletePatch,
  listPatches,
  loadModules,
  loadRack,
  saveModule,
  savePatch,
  saveRack,
} from '../src/server/storage';
import { OfflinePatchDesigner } from '../src/core/designer';

const REAL_DATA_DIR = path.resolve(__dirname, '..', 'data');

describe('Local File Persistence Storage (TDD)', () => {
  let tmpDataDir: string;

  beforeEach(() => {
    tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eurorack-storage-'));
    fs.cpSync(REAL_DATA_DIR, tmpDataDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  });

  it('updates a module spec safely and bumps revision', () => {
    const modules = loadModules(tmpDataDir);
    const utune = modules.get('tubbutec-utune')!;
    const updated = saveModule(tmpDataDir, {
      ...utune,
      revision: utune.revision + 1,
      practicalNotes: [...utune.practicalNotes, 'Nota revisada por usuario.'],
    });
    expect(updated.revision).toBe(2);
    const reloaded = loadModules(tmpDataDir).get('tubbutec-utune')!;
    expect(reloaded.practicalNotes).toContain('Nota revisada por usuario.');
  });

  it('rejects unsafe IDs with path traversal', () => {
    const rack = loadRack(tmpDataDir);
    expect(() => saveRack(tmpDataDir, rack)).not.toThrow();
    expect(() => deletePatch(tmpDataDir, '../rack')).toThrow();
  });

  it('saves, lists, exports markdown, and deletes patches cleanly', () => {
    const modules = loadModules(tmpDataDir);
    const rack = loadRack(tmpDataDir);
    const designed = new OfflinePatchDesigner().design({
      presetId: 'duophonic-vibrato',
      rack,
      modules,
      activeInstanceIds: rack.instances.filter((i) => i.active).map((i) => i.instanceId),
    });

    const saved = savePatch(tmpDataDir, { ...designed, id: 'patch-duofonia-test' });
    expect(saved.verification.orderedConnections.length).toBeGreaterThan(10);

    const patches = listPatches(tmpDataDir);
    expect(patches.some((p) => p.id === 'patch-duofonia-test')).toBe(true);
    expect(fs.existsSync(path.join(tmpDataDir, 'patches', 'patch-duofonia-test.md'))).toBe(true);

    deletePatch(tmpDataDir, 'patch-duofonia-test');
    expect(listPatches(tmpDataDir).some((p) => p.id === 'patch-duofonia-test')).toBe(false);
  });
});
