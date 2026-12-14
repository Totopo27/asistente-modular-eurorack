import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  deletePatch,
  listPatches,
  loadModules,
  loadRack,
  saveModule,
  savePatch,
  saveRack,
} from './storage';
import { analyzePatch } from '../core/analyzer';
import { OfflinePatchDesigner, type DesignRequest } from '../core/designer';
import { adaptPatch, type AdaptationAction } from '../core/adapter';
import { exportPatchToMarkdown, exportPatchToMermaid } from '../core/exporter';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const PORT = Number(process.env.PORT ?? 3001);

const designer = new OfflinePatchDesigner();

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

async function readBody(req: http.IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString('utf-8').trim();
  return text ? JSON.parse(text) : {};
}

export function createApiServer(dataDir = DATA_DIR): http.Server {
  return http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      res.end();
      return;
    }

    const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
    const pathname = url.pathname;

    try {
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/modules' && req.method === 'GET') {
        const modules = Array.from(loadModules(dataDir).values());
        return sendJson(res, 200, { modules });
      }

      if (pathname === '/api/modules' && req.method === 'POST') {
        const body = await readBody(req);
        const saved = saveModule(dataDir, body);
        return sendJson(res, 201, { module: saved });
      }

      if (pathname.startsWith('/api/modules/') && req.method === 'PUT') {
        const id = decodeURIComponent(pathname.slice('/api/modules/'.length));
        const body = await readBody(req);
        const saved = saveModule(dataDir, { ...body, id });
        return sendJson(res, 200, { module: saved });
      }

      if (pathname === '/api/rack' && req.method === 'GET') {
        return sendJson(res, 200, { rack: loadRack(dataDir) });
      }

      if (pathname === '/api/rack' && req.method === 'PUT') {
        const body = await readBody(req);
        return sendJson(res, 200, { rack: saveRack(dataDir, body) });
      }

      if (pathname === '/api/patches' && req.method === 'GET') {
        return sendJson(res, 200, { patches: listPatches(dataDir) });
      }

      if (pathname === '/api/patches' && req.method === 'POST') {
        const body = await readBody(req);
        const saved = savePatch(dataDir, body);
        return sendJson(res, 201, { patch: saved });
      }

      if (pathname.startsWith('/api/patches/') && req.method === 'PUT') {
        const id = decodeURIComponent(pathname.slice('/api/patches/'.length));
        const body = await readBody(req);
        const saved = savePatch(dataDir, { ...body, id });
        return sendJson(res, 200, { patch: saved });
      }

      if (pathname.startsWith('/api/patches/') && req.method === 'DELETE') {
        const id = decodeURIComponent(pathname.slice('/api/patches/'.length));
        deletePatch(dataDir, id);
        return sendJson(res, 200, { deleted: id });
      }

      if (pathname === '/api/analyze' && req.method === 'POST') {
        const body = await readBody(req);
        const rack = loadRack(dataDir);
        const modules = loadModules(dataDir);
        return sendJson(res, 200, { patch: analyzePatch(body, rack, modules) });
      }

      if (pathname === '/api/design' && req.method === 'POST') {
        const body = (await readBody(req)) as Omit<DesignRequest, 'rack' | 'modules'>;
        const rack = loadRack(dataDir);
        const modules = loadModules(dataDir);
        const patch = designer.design({ ...body, rack, modules });
        return sendJson(res, 200, { patch });
      }

      if (pathname === '/api/adapt' && req.method === 'POST') {
        const body = (await readBody(req)) as { patch: any; action: AdaptationAction };
        const rack = loadRack(dataDir);
        const modules = loadModules(dataDir);
        const result = adaptPatch(body.patch, { action: body.action, rack, modules });
        return sendJson(res, 200, result);
      }

      if (pathname === '/api/export' && req.method === 'POST') {
        const body = await readBody(req);
        const rack = loadRack(dataDir);
        const modules = loadModules(dataDir);
        const analyzed = analyzePatch(body, rack, modules);
        return sendJson(res, 200, {
          markdown: exportPatchToMarkdown(analyzed, rack, modules),
          mermaid: exportPatchToMermaid(analyzed, rack, modules),
        });
      }

      return sendJson(res, 404, { error: 'Ruta no encontrada' });
    } catch (err: any) {
      return sendJson(res, 400, { error: err?.message ?? 'Error al procesar solicitud' });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createApiServer();
  server.listen(PORT, () => {
    console.log(`Eurorack API server listening on http://localhost:${PORT}`);
  });
}
