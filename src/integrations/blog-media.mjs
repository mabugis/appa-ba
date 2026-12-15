import { createReadStream, existsSync, promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VIDEO_EXTENSIONS,
  getExtension,
  isRelativeMediaUrl,
  toBlogAssetUrl,
} from '../utils/media-paths.mjs';

const STATIC_MEDIA_EXTENSIONS = new Set([
  ...VIDEO_EXTENSIONS,
  '.mp3',
  '.wav',
  '.ogg',
  '.pdf',
]);

const MIME_TYPES = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/mp4',
  '.ogv': 'video/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.pdf': 'application/pdf',
};

function getBlogPostSlug(fileURL, blogDir) {
  if (!fileURL) return null;
  let filePath;
  try {
    filePath = fileURLToPath(fileURL);
  } catch {
    return null;
  }
  const rel = path.relative(blogDir, filePath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  const dir = path.dirname(rel);
  if (dir === '.') return null;
  return dir.split(path.sep).join('/');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Turns standalone Markdown video embeds (`![caption](./clip.mp4)`) into
 * `<figure><video ... /><figcaption>...</figcaption></figure>` during the
 * mdast phase so Astro's `collect-images` plugin never passes videos to Sharp.
 */
function createVideoMdastPlugin(blogDir) {
  return {
    name: 'blog-video-media',
    paragraph(node, ctx) {
      const slug = getBlogPostSlug(ctx.fileURL, blogDir);
      if (!slug || !node.children || node.children.length !== 1) return;

      const child = node.children[0];
      if (child.type !== 'image') return;

      const url = child.url ?? '';
      if (!VIDEO_EXTENSIONS.has(getExtension(url)) || !isRelativeMediaUrl(url))
        return;

      const src = toBlogAssetUrl(url, slug);
      if (!src) return;

      const caption = (child.alt ?? '').trim();
      const figcaption = caption
        ? `<figcaption>${escapeHtml(caption)}</figcaption>`
        : '';
      const html = `<figure class="media-figure"><video controls playsinline preload="metadata" src="${escapeHtml(src)}"></video>${figcaption}</figure>`;
      ctx.replaceNode(node, { type: 'html', value: html });
    },
  };
}

/**
 * Runs in hast before Astro's `image-marker` plugin so standalone images keep
 * full Sharp optimization while gaining `<figure>` / `<figcaption>` wrappers.
 * Also rewrites relative `src` paths on raw `<video>` and `<source>` tags.
 */
function createMediaFigureHastPlugin(blogDir) {
  return {
    name: 'blog-image-figures',
    element: {
      filter: ['p', 'video', 'source'],
      visit(node, ctx) {
        const slug = getBlogPostSlug(ctx.fileURL, blogDir);
        if (!slug) return;

        if (node.tagName === 'video' || node.tagName === 'source') {
          const rawSrc = node.properties?.src;
          if (typeof rawSrc === 'string' && isRelativeMediaUrl(rawSrc)) {
            const resolved = toBlogAssetUrl(rawSrc, slug);
            if (resolved) ctx.setProperty(node, 'src', resolved);
          }
          return;
        }

        if (node.tagName === 'p') {
          const meaningful = (node.children ?? []).filter(
            (child) => !(child.type === 'text' && child.value.trim() === ''),
          );
          if (meaningful.length !== 1) return;

          const img = meaningful[0];
          if (img.type !== 'element' || img.tagName !== 'img') return;

          const alt =
            typeof img.properties?.alt === 'string'
              ? img.properties.alt.trim()
              : '';
          if (!alt) return;

          const clonedImg = {
            type: 'element',
            tagName: 'img',
            properties: { ...img.properties },
            children: [],
          };

          ctx.replaceNode(node, {
            type: 'element',
            tagName: 'figure',
            properties: { className: ['media-figure'] },
            children: [
              clonedImg,
              {
                type: 'element',
                tagName: 'figcaption',
                properties: {},
                children: [{ type: 'text', value: alt }],
              },
            ],
          });
        }
      },
    },
  };
}

/**
 * Dev-server middleware for co-located blog videos/audio/PDFs. Supports HTTP
 * Range (206 Partial Content) because Chromium and Safari require byte-range
 * responses for metadata preloading and timeline seeking.
 */
async function serveStaticMedia(req, res, next, blogDir) {
  const method = req.method?.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') return next();

  const rawUrl = (req.url ?? '').split(/[?#]/)[0];
  if (!rawUrl.startsWith('/blog/')) return next();

  let relPath;
  try {
    relPath = decodeURIComponent(rawUrl.slice('/blog/'.length));
  } catch {
    return next();
  }

  const ext = getExtension(relPath);
  if (!STATIC_MEDIA_EXTENSIONS.has(ext) || !relPath.includes('/'))
    return next();

  const fullPath = path.resolve(blogDir, relPath);
  if (!fullPath.startsWith(blogDir + path.sep)) return next();

  let stat;
  try {
    stat = await fs.stat(fullPath);
  } catch {
    return next();
  }
  if (!stat.isFile()) return next();

  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const rangeHeader = req.headers.range;

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      return res.end();
    }

    const start = match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match[2]
      ? Math.min(Number.parseInt(match[2], 10), stat.size - 1)
      : stat.size - 1;

    if (
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      start > end ||
      start >= stat.size
    ) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      return res.end();
    }

    res.writeHead(206, {
      'Content-Type': contentType,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
    });
    if (method === 'HEAD') return res.end();
    return createReadStream(fullPath, { start, end }).pipe(res);
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(stat.size),
  });
  if (method === 'HEAD') return res.end();
  return createReadStream(fullPath).pipe(res);
}

async function copyStaticBlogMedia(blogDir, outBlogDir, relDir = '') {
  const currentDir = relDir ? path.join(blogDir, relDir) : blogDir;
  if (!existsSync(currentDir)) return;

  const entries = await fs.readdir(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const entryRel = relDir ? path.join(relDir, entry.name) : entry.name;
    if (entry.isDirectory()) {
      await copyStaticBlogMedia(blogDir, outBlogDir, entryRel);
    } else if (relDir && entry.isFile()) {
      if (!STATIC_MEDIA_EXTENSIONS.has(getExtension(entry.name))) continue;
      const srcPath = path.join(blogDir, entryRel);
      const destPath = path.join(outBlogDir, entryRel);
      await fs.mkdir(path.dirname(destPath), { recursive: true });
      await fs.copyFile(srcPath, destPath);
    }
  }
}

export default function blogMedia() {
  let blogDir = '';

  return {
    name: 'blog-media',
    hooks: {
      'astro:config:setup'({ config }) {
        blogDir = path.resolve(fileURLToPath(config.root), 'src/content/blog');

        const processor = config.markdown?.processor;
        if (processor?.name === 'satteri' && processor.options) {
          processor.options.mdastPlugins ??= [];
          processor.options.hastPlugins ??= [];
          processor.options.mdastPlugins.push(createVideoMdastPlugin(blogDir));
          processor.options.hastPlugins.push(
            createMediaFigureHastPlugin(blogDir),
          );
        }
      },
      'astro:server:setup'({ server }) {
        server.middlewares.use((req, res, next) =>
          serveStaticMedia(req, res, next, blogDir),
        );
      },
      async 'astro:build:done'({ dir }) {
        const outBlogDir = path.join(fileURLToPath(dir), 'blog');
        await copyStaticBlogMedia(blogDir, outBlogDir);
      },
    },
  };
}
