import type { AnalyzedPatch, ModuleSpec, RackConfig, SignalType } from './types';

function sanitizeMermaidLabel(text: string): string {
  return text
    .replace(/[\r\n]+/g, ' ')
    .replace(/"/g, "'")
    .replace(/\|/g, '/')
    .replace(/`/g, "'")
    .replace(/[<>]/g, '')
    .trim();
}

function sanitizeSingleLine(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').trim();
}

function escapeMarkdownCell(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|');
}

const SIGNAL_ARROW: Record<SignalType, string> = {
  audio: '==>',
  'cv-pitch': '-->',
  'cv-mod': '-.->',
  gate: '-->',
  trigger: '-->',
  clock: '-.->',
  midi: '-->',
  utility: '-->',
};

const SIGNAL_LABEL: Record<SignalType, string> = {
  audio: 'Audio',
  'cv-pitch': '1V/Oct',
  'cv-mod': 'CV Mod',
  gate: 'Gate',
  trigger: 'Trig',
  clock: 'Clock',
  midi: 'MIDI',
  utility: 'Util',
};

/**
 * Generates a valid Mermaid flowchart LR representation of an analyzed patch.
 */
export function exportPatchToMermaid(
  patch: AnalyzedPatch,
  rack: RackConfig,
  _modules: Map<string, ModuleSpec>,
): string {
  const rackMap = new Map(rack.instances.map((i) => [i.instanceId, i]));
  const lines: string[] = ['flowchart LR'];

  const usedInstances = new Set<string>();
  for (const c of patch.verification.orderedConnections) {
    usedInstances.add(c.from.instanceId);
    usedInstances.add(c.to.instanceId);
  }

  const nodeIds = new Map<string, string>();
  const usedSafeIds = new Set<string>();
  for (const id of usedInstances) {
    const base = id.replace(/[^a-zA-Z0-9_]/g, '_') || 'node';
    let safeNodeId = base;
    let suffix = 2;
    while (usedSafeIds.has(safeNodeId)) {
      safeNodeId = `${base}_${suffix}`;
      suffix++;
    }
    usedSafeIds.add(safeNodeId);
    nodeIds.set(id, safeNodeId);

    const alias = rackMap.get(id)?.alias ?? id;
    lines.push(`  ${safeNodeId}["${sanitizeMermaidLabel(alias)}"]`);
  }

  for (const c of patch.verification.orderedConnections) {
    const fromNode = nodeIds.get(c.from.instanceId)!;
    const toNode = nodeIds.get(c.to.instanceId)!;
    const arrow = SIGNAL_ARROW[c.inferredSignalType];
    const sigName = SIGNAL_LABEL[c.inferredSignalType];
    const label = sanitizeMermaidLabel(`${sigName}: ${c.from.jackId} → ${c.to.jackId}`);
    lines.push(`  ${fromNode} ${arrow}|"${label}"| ${toNode}`);
  }

  return lines.join('\n');
}

/**
 * Exports a complete research-ready Spanish Markdown document for a patch.
 */
export function exportPatchToMarkdown(
  patch: AnalyzedPatch,
  rack: RackConfig,
  modules: Map<string, ModuleSpec>,
): string {
  const rackMap = new Map(rack.instances.map((i) => [i.instanceId, i]));
  const mermaid = exportPatchToMermaid(patch, rack, modules);

  const lines: string[] = [
    `# ${sanitizeSingleLine(patch.title)}`,
    '',
    `- **Fecha de creación:** ${sanitizeSingleLine(patch.createdAt)}`,
    `- **Última actualización:** ${sanitizeSingleLine(patch.updatedAt)}`,
    `- **Etiquetas:** ${patch.tags.length > 0 ? sanitizeSingleLine(patch.tags.join(', ')) : 'Sin etiquetas'}`,
    `- **Objetivo:** ${patch.goal ? sanitizeSingleLine(patch.goal) : 'No especificado'}`,
    '',
    '## Resumen del funcionamiento',
    '',
    patch.explanation.overview,
    '',
    '## Diagrama de conexiones',
    '',
    '```mermaid',
    mermaid,
    '```',
    '',
    '## Conexiones ordenadas por flujo lógico',
    '',
    '| # | Etapa | Tipo | Origen | Destino | Explicación |',
    '| :---: | :--- | :--- | :--- | :--- | :--- |',
  ];

  for (const c of patch.verification.orderedConnections) {
    const fromAlias = rackMap.get(c.from.instanceId)?.alias ?? c.from.instanceId;
    const toAlias = rackMap.get(c.to.instanceId)?.alias ?? c.to.instanceId;
    lines.push(
      `| ${c.stepNumber} | ${c.stage} | ${SIGNAL_LABEL[c.inferredSignalType]} | ${escapeMarkdownCell(fromAlias)} (${escapeMarkdownCell(c.from.jackId)}) | ${escapeMarkdownCell(toAlias)} (${escapeMarkdownCell(c.to.jackId)}) | ${escapeMarkdownCell(c.explanation)} |`,
    );
  }

  if (patch.explanation.controlNotes.length > 0) {
    lines.push('', '## Posición de perillas, interruptores y menús', '');
    for (const note of patch.explanation.controlNotes) {
      lines.push(`- ${note}`);
    }
  }

  if (patch.verification.brokenNormalizations.length > 0) {
    lines.push('', '## Normalizaciones internas afectadas', '');
    for (const norm of patch.verification.brokenNormalizations) {
      lines.push(`- **${norm.moduleAlias} (${norm.brokenByJack}):** ${norm.note}`);
    }
  }

  if (patch.verification.advisories.length > 0) {
    lines.push('', '## Avisos orientativos', '');
    for (const adv of patch.verification.advisories) {
      lines.push(`- **[${adv.severity.toUpperCase()}] ${adv.title}:** ${adv.detail}`);
    }
  }

  if (patch.personalNotes) {
    lines.push('', '## Notas personales de laboratorio', '', patch.personalNotes);
  }

  return lines.join('\n') + '\n';
}
