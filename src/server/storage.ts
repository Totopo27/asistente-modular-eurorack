import fs from 'node:fs';
import path from 'node:path';
import type { AnalyzedPatch, ModuleSpec, PatchDocument, RackConfig } from '../core/types';
import { ModuleSpecSchema, PatchDocumentSchema, RackConfigSchema } from '../core/schemas';
import { analyzePatch } from '../core/analyzer';
import { exportPatchToMarkdown } from '../core/exporter';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function assertSafeId(id: string, kind: string): void {
  if (!SAFE_ID_REGEX.test(id)) {
    throw new Error(`Identificador inválido para ${kind}: "${id}"`);
  }
}

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function loadModules(dataDir: string): Map<string, ModuleSpec> {
  const dir = path.join(dataDir, 'modules');
  ensureDir(dir);
  const map = new Map<string, ModuleSpec>();
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith('.json')) continue;
    const raw = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
    const parsed = ModuleSpecSchema.parse(raw);
    map.set(parsed.id, parsed);
  }
  return map;
}

export function saveModule(dataDir: string, spec: ModuleSpec): ModuleSpec {
  assertSafeId(spec.id, 'módulo');
  const validated = ModuleSpecSchema.parse({
    ...spec,
    lastReviewed: new Date().toISOString().slice(0, 10),
  });
  const dir = path.join(dataDir, 'modules');
  ensureDir(dir);
  fs.writeFileSync(path.join(dir, `${validated.id}.json`), JSON.stringify(validated, null, 2) + '\n', 'utf-8');
  return validated;
}

export function loadRack(dataDir: string): RackConfig {
  const rackPath = path.join(dataDir, 'rack.json');
  const raw = JSON.parse(fs.readFileSync(rackPath, 'utf-8'));
  return RackConfigSchema.parse(raw);
}

export function saveRack(dataDir: string, rack: RackConfig): RackConfig {
  const validated = RackConfigSchema.parse(rack);
  const rackPath = path.join(dataDir, 'rack.json');
  fs.writeFileSync(rackPath, JSON.stringify(validated, null, 2) + '\n', 'utf-8');
  return validated;
}

export function listPatches(dataDir: string): AnalyzedPatch[] {
  const dir = path.join(dataDir, 'patches');
  ensureDir(dir);
  const modules = loadModules(dataDir);
  const rack = loadRack(dataDir);
  const patches: AnalyzedPatch[] = [];

  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith('.json')) continue;
    const raw = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
    const doc = PatchDocumentSchema.parse(raw);
    patches.push(analyzePatch(doc, rack, modules));
  }

  return patches.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function savePatch(dataDir: string, patch: PatchDocument): AnalyzedPatch {
  assertSafeId(patch.id, 'patch');
  const dir = path.join(dataDir, 'patches');
  ensureDir(dir);

  const doc = PatchDocumentSchema.parse({
    ...patch,
    updatedAt: new Date().toISOString(),
  });

  const modules = loadModules(dataDir);
  const rack = loadRack(dataDir);
  const analyzed = analyzePatch(doc, rack, modules);

  fs.writeFileSync(path.join(dir, `${doc.id}.json`), JSON.stringify(doc, null, 2) + '\n', 'utf-8');
  const md = exportPatchToMarkdown(analyzed, rack, modules);
  fs.writeFileSync(path.join(dir, `${doc.id}.md`), md, 'utf-8');

  return analyzed;
}

export function deletePatch(dataDir: string, id: string): void {
  assertSafeId(id, 'patch');
  const dir = path.join(dataDir, 'patches');
  const jsonPath = path.join(dir, `${id}.json`);
  const mdPath = path.join(dir, `${id}.md`);
  if (fs.existsSync(jsonPath)) fs.unlinkSync(jsonPath);
  if (fs.existsSync(mdPath)) fs.unlinkSync(mdPath);
}
