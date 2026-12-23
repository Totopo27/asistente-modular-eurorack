import type {
  AnalyzedPatch,
  ModuleSpec,
  PatchDocument,
  RackConfig,
} from '../core/types';
import type { DesignPresetId } from '../core/designer';
import type { AdaptationAction } from '../core/adapter';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error ?? `Error HTTP ${res.status}`);
  }
  return data as T;
}

export const api = {
  getModules: () => request<{ modules: ModuleSpec[] }>('/api/modules'),
  createModule: (spec: ModuleSpec) =>
    request<{ module: ModuleSpec }>('/api/modules', {
      method: 'POST',
      body: JSON.stringify(spec),
    }),
  updateModule: (spec: ModuleSpec) =>
    request<{ module: ModuleSpec }>(`/api/modules/${encodeURIComponent(spec.id)}`, {
      method: 'PUT',
      body: JSON.stringify(spec),
    }),
  getRack: () => request<{ rack: RackConfig }>('/api/rack'),
  saveRack: (rack: RackConfig) =>
    request<{ rack: RackConfig }>('/api/rack', {
      method: 'PUT',
      body: JSON.stringify(rack),
    }),
  getPatches: () => request<{ patches: AnalyzedPatch[] }>('/api/patches'),
  savePatch: (patch: PatchDocument) =>
    request<{ patch: AnalyzedPatch }>('/api/patches', {
      method: 'POST',
      body: JSON.stringify(patch),
    }),
  updatePatch: (patch: PatchDocument) =>
    request<{ patch: AnalyzedPatch }>(`/api/patches/${encodeURIComponent(patch.id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  deletePatch: (id: string) =>
    request<{ deleted: string }>(`/api/patches/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  analyzePatch: (patch: PatchDocument) =>
    request<{ patch: AnalyzedPatch }>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify(patch),
    }),
  designPatch: (payload: {
    presetId: DesignPresetId;
    customGoal?: string;
    activeInstanceIds: string[];
  }) =>
    request<{ patch: AnalyzedPatch }>('/api/design', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adaptPatch: (payload: { patch: PatchDocument; action: AdaptationAction }) =>
    request<{ patch: AnalyzedPatch; notes: string[] }>('/api/adapt', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  exportPatch: (patch: PatchDocument) =>
    request<{ markdown: string; mermaid: string }>('/api/export', {
      method: 'POST',
      body: JSON.stringify(patch),
    }),
};
