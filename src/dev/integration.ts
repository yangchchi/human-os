import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { AstroIntegration } from 'astro';
import { imagesRoot, maxImageBytes } from '../lib/images';
import { postsRoot } from '../lib/posts';

const MAX_BODY = 2 * 1024 * 1024;
const MAX_IMAGE_BODY = maxImageBytes + 1024 * 1024;

async function toRequest(req: IncomingMessage, limit = MAX_BODY): Promise<Request> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new RangeError('too large');
    chunks.push(chunk);
  }
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
  }
  const method = req.method ?? 'GET';
  return new Request(`http://${req.headers.host}${req.url}`, {
    method,
    headers,
    body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
  });
}

async function send(res: ServerResponse, response: Response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}

type Loader = (id: string) => Promise<Record<string, unknown>>;

async function middleware(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
  refresh: () => void,
  load: Loader,
) {
  const pathname = req.url ? new URL(req.url, 'http://x').pathname : '';
  if (pathname.startsWith('/images/') && (req.method === 'GET' || req.method === 'HEAD')) {
    const { serveImage } = (await load('/src/lib/images.ts')) as typeof import('../lib/images');
    const response = serveImage(pathname);
    if (response) {
      void send(res, req.method === 'HEAD' ? new Response(null, { status: response.status, headers: response.headers }) : response);
      return;
    }
  }
  if (pathname !== '/api/posts' && pathname !== '/api/images') return next();
  try {
    if (pathname === '/api/images') {
      const { handleImageUpload } = (await load('/src/lib/images.ts')) as typeof import('../lib/images');
      await send(res, await handleImageUpload(await toRequest(req, MAX_IMAGE_BODY)));
      return;
    }
    const { handleApi } = (await load('/src/dev/api.ts')) as typeof import('./api');
    const response = await handleApi(await toRequest(req));
    if (req.method !== 'GET' && response.ok) refresh();
    await send(res, response);
  } catch (error) {
    res.statusCode = error instanceof RangeError ? 413 : 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: error instanceof RangeError ? '内容过长' : '服务器出错' }));
  }
}

export function localWriting(): AstroIntegration {
  return {
    name: 'local-writing',
    hooks: {
      'astro:config:setup': ({ command, injectRoute, updateConfig }) => {
        if (command !== 'dev') return;
        injectRoute({ pattern: '/write', entrypoint: new URL('./write.astro', import.meta.url) });
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'local-writing-api',
                configureServer(server) {
                  // Astro caches getStaticPaths() in dev; this event makes it re-read the posts.
                  const refresh = () => {
                    for (const [name, env] of Object.entries(server.environments)) {
                      if (name !== 'client') env.hot.send('astro:content-changed', {});
                    }
                  };
                  server.watcher.add(postsRoot);
                  server.watcher.add(imagesRoot);
                  server.watcher.on('all', (_event, file) => {
                    if (path.resolve(file).startsWith(postsRoot + path.sep) && file.endsWith('.md')) refresh();
                  });
                  // Load through Vite so category and article-reading changes apply without restarting.
                  const load: Loader = (id) => server.ssrLoadModule(id);
                  server.middlewares.use((req, res, next) => middleware(req, res, next, refresh, load));
                },
              },
            ],
          },
        });
      },
    },
  };
}
