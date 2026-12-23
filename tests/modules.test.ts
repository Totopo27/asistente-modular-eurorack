import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ModuleSpecSchema, RackConfigSchema } from '../src/core/schemas';

const ROOT = path.resolve(__dirname, '..');
const MODULES_DIR = path.join(ROOT, 'data', 'modules');
const RACK_PATH = path.join(ROOT, 'data', 'rack.json');

describe('Eurorack Module Library & Rack Schema', () => {
  const files = fs.readdirSync(MODULES_DIR).filter((f) => f.endsWith('.json'));

  it('loads all 20 distinct module definitions', () => {
    expect(files.length).toBe(20);
  });

  it('validates every module JSON against ModuleSpecSchema with unique jack/control IDs', () => {
    for (const file of files) {
      const raw = JSON.parse(fs.readFileSync(path.join(MODULES_DIR, file), 'utf-8'));
      const parsed = ModuleSpecSchema.safeParse(raw);
      if (!parsed.success) {
        throw new Error(`Invalid module ${file}: ${parsed.error.message}`);
      }
      const mod = parsed.data;
      expect(`${mod.id}.json`).toBe(file);

      const jackIds = mod.jacks.map((j) => j.id);
      expect(new Set(jackIds).size).toBe(jackIds.length);

      const controlIds = mod.controls.map((c) => c.id);
      expect(new Set(controlIds).size).toBe(controlIds.length);

      for (const norm of mod.normalizations) {
        expect(jackIds).toContain(norm.sourceJack);
        expect(jackIds).toContain(norm.targetJack);
        expect(jackIds).toContain(norm.brokenBy);
      }
    }
  });

  it('validates rack.json and ensures all 23 physical instances map to valid modules', () => {
    const rawRack = JSON.parse(fs.readFileSync(RACK_PATH, 'utf-8'));
    const parsedRack = RackConfigSchema.parse(rawRack);
    expect(parsedRack.instances.length).toBe(23);

    const moduleIds = new Set(files.map((f) => f.replace(/\.json$/, '')));
    const instanceIds = parsedRack.instances.map((i) => i.instanceId);
    expect(new Set(instanceIds).size).toBe(instanceIds.length);

    for (const inst of parsedRack.instances) {
      expect(moduleIds.has(inst.moduleId)).toBe(true);
    }
  });
});
