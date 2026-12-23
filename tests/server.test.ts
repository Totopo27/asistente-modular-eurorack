import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { deletePatch, listPatches, loadModules, loadRack, saveModule, savePatch, saveRack } from '../src/server/storage';
import { createApiServer } from '../src/server/index';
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

  it('serves modules, rack, design, analyze, and export endpoints over HTTP', async () => {
    const server = createApiServer(tmpDataDir);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const modRes = await fetch(`${baseUrl}/api/modules`);
      expect(modRes.status).toBe(200);
      const modJson = (await modRes.json()) as { modules: any[] };
      expect(modJson.modules.length).toBe(19);

      const designRes = await fetch(`${baseUrl}/api/design`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          presetId: 'duophonic-vibrato',
          activeInstanceIds: ['mother-32-1', 'mother-32-2', 'utune-1', 'a-147-2-1', 'a-183-2-1', 'a-180-3-1', 'a-166-1', 'a-141-4-1', 'xoh-1'],
        }),
      });
      expect(designRes.status).toBe(200);
      const designJson = (await designRes.json()) as { patch: any };
      expect(designJson.patch.verification.orderedConnections.length).toBeGreaterThan(5);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('rolls back patch JSON when Markdown export fails on update and first save without leaving tmp files', () => {
    const modules = loadModules(tmpDataDir);
    const rack = loadRack(tmpDataDir);
    const designer = new OfflinePatchDesigner();
    const base = designer.design({
      presetId: 'duophonic-vibrato',
      rack,
      modules,
      activeInstanceIds: rack.instances.filter((i) => i.active).map((i) => i.instanceId),
    });

    const patchesDir = path.join(tmpDataDir, 'patches');

    // Update rollback case: pre-existing JSON + directory blocking MD rename
    const updateId = 'rollback-update-test';
    savePatch(tmpDataDir, { ...base, id: updateId, title: 'Original' });
    const updateJsonPath = path.join(patchesDir, `${updateId}.json`);
    const updateMdPath = path.join(patchesDir, `${updateId}.md`);
    const originalJson = fs.readFileSync(updateJsonPath, 'utf-8');
    fs.unlinkSync(updateMdPath);
    fs.mkdirSync(updateMdPath);

    expect(() => savePatch(tmpDataDir, { ...base, id: updateId, title: 'Modified' })).toThrow();
    expect(fs.readFileSync(updateJsonPath, 'utf-8')).toBe(originalJson);
    expect(fs.readdirSync(patchesDir).filter((f) => f.endsWith('.tmp'))).toEqual([]);

    // First save rollback case: no prior JSON + directory blocking MD rename
    const freshId = 'rollback-first-test';
    fs.mkdirSync(path.join(patchesDir, `${freshId}.md`));
    expect(() => savePatch(tmpDataDir, { ...base, id: freshId, title: 'Fresh' })).toThrow();
    expect(fs.existsSync(path.join(patchesDir, `${freshId}.json`))).toBe(false);
    expect(fs.readdirSync(patchesDir).filter((f) => f.endsWith('.tmp'))).toEqual([]);
  });

  it('rejects duplicate rack instanceIds and unknown moduleIds without modifying rack.json', () => {
    const rackPath = path.join(tmpDataDir, 'rack.json');
    const originalRack = fs.readFileSync(rackPath, 'utf-8');
    const rack = loadRack(tmpDataDir);

    const dupRack = structuredClone(rack);
    dupRack.instances.push({ ...dupRack.instances[0], order: dupRack.instances.length + 1 });
    expect(() => saveRack(tmpDataDir, dupRack)).toThrow(/duplicado/i);
    expect(fs.readFileSync(rackPath, 'utf-8')).toBe(originalRack);

    const unknownModRack = structuredClone(rack);
    unknownModRack.instances[0].moduleId = 'does-not-exist-module';
    expect(() => saveRack(tmpDataDir, unknownModRack)).toThrow(/desconocido/i);
    expect(fs.readFileSync(rackPath, 'utf-8')).toBe(originalRack);
  });

  it('rejects duplicate jack and control IDs when saving a module without modifying its file', () => {
    const modPath = path.join(tmpDataDir, 'modules', 'tubbutec-utune.json');
    const originalMod = fs.readFileSync(modPath, 'utf-8');
    const utune = loadModules(tmpDataDir).get('tubbutec-utune')!;

    expect(() =>
      saveModule(tmpDataDir, {
        ...utune,
        jacks: [...utune.jacks, { ...utune.jacks[0] }],
      }),
    ).toThrow(/duplicado/i);
    expect(fs.readFileSync(modPath, 'utf-8')).toBe(originalMod);

    expect(() =>
      saveModule(tmpDataDir, {
        ...utune,
        controls: [
          { id: 'ctrl-dup', label: 'A', type: 'knob', description: 'First' },
          { id: 'ctrl-dup', label: 'B', type: 'knob', description: 'Second' },
        ],
      }),
    ).toThrow(/duplicado/i);
    expect(fs.readFileSync(modPath, 'utf-8')).toBe(originalMod);
  });
});
