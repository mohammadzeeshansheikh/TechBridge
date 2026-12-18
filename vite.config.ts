import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type {IncomingMessage, ServerResponse} from 'http';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const HOP_BY_HOP_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
]);

async function readRequestBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

function createSpringApiMiddleware(targetBaseUrl: string) {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next: (err?: unknown) => void,
  ): Promise<void> => {
    const reqUrl = req.url || '';
    if (
      reqUrl !== '/api' &&
      !reqUrl.startsWith('/api/') &&
      !reqUrl.startsWith('/api?')
    ) {
      next();
      return;
    }

    const method = (req.method || 'GET').toUpperCase();
    const forwardHeaders: Record<string, string> = {};
    for (const [key, value] of Object.entries(req.headers)) {
      if (HOP_BY_HOP_HEADERS.has(key.toLowerCase()) || value === undefined) {
        continue;
      }
      forwardHeaders[key] = Array.isArray(value) ? value.join(', ') : value;
    }

    try {
      const hasBody = method !== 'GET' && method !== 'HEAD';
      const bodyBuffer = hasBody ? await readRequestBody(req) : undefined;
      const upstream = await fetch(`${targetBaseUrl}${reqUrl}`, {
        method,
        headers: forwardHeaders,
        body: hasBody && bodyBuffer && bodyBuffer.length > 0 ? new Uint8Array(bodyBuffer) : undefined,
        signal: AbortSignal.timeout(1500),
      });

      res.statusCode = upstream.status;
      upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (lower === 'content-encoding' || HOP_BY_HOP_HEADERS.has(lower)) {
          return;
        }
        res.setHeader(key, value);
      });

      const responseData = Buffer.from(await upstream.arrayBuffer());
      res.end(responseData);
    } catch {
      if (!res.headersSent) {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(
        JSON.stringify({
          status: 503,
          code: 'BACKEND_OFFLINE',
          message:
            'Spring Boot API is offline on http://localhost:8080. Start TechBridge_Backend in Eclipse IDE.',
          fieldErrors: null,
          timestamp: new Date().toISOString(),
        }),
      );
    }
  };
}

function springApiProxyPlugin(): Plugin {
  const targetBaseUrl = process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:8080';
  const middleware = createSpringApiMiddleware(targetBaseUrl);

  return {
    name: 'spring-api-safe-proxy',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      springApiProxyPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
