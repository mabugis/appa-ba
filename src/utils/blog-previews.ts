import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import {
  VIDEO_EXTENSIONS,
  encodeRelativePath,
  getExtension,
  normalizeRelativePath,
} from './media-paths.mjs';

export interface BlogMediaPreview {
  type: 'image' | 'gif' | 'video';
  src: string;
  alt: string;
  width?: number;
  height?: number;
  poster?: string;
}

const IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.svg',
]);
const GIF_EXTENSIONS = new Set(['.gif']);
const POSTER_EXTENSIONS = ['.poster.jpg', '.poster.png', '.poster.webp'];

const blogImageModules = import.meta.glob<{ default: ImageMetadata }>(
  '../content/blog/**/*.{jpg,jpeg,png,webp,avif,svg,gif}',
  { eager: true },
);

/**
 * Parse intrinsic display dimensions from an MP4/MOV `tkhd` atom so video
 * preview cards reserve their exact aspect ratio at build time (zero CLS).
 */
const readMp4Dimensions = async (
  filePath: string,
): Promise<{ width: number; height: number } | null> => {
  try {
    const buf = await fs.readFile(filePath);
    let result: { width: number; height: number } | null = null;

    const walk = (start: number, end: number) => {
      let offset = start;
      while (offset + 8 <= end && !result) {
        let size = buf.readUInt32BE(offset);
        const type = buf.toString('ascii', offset + 4, offset + 8);
        let headerSize = 8;
        if (size === 0) {
          size = end - offset;
        } else if (size === 1) {
          if (offset + 16 > end) break;
          size = Number(buf.readBigUInt64BE(offset + 8));
          headerSize = 16;
        }
        if (size < headerSize || offset + size > end) break;

        if (type === 'tkhd') {
          const version = buf[offset + headerSize];
          const dimOffset = offset + headerSize + (version === 1 ? 88 : 76);
          if (dimOffset + 8 <= offset + size) {
            const width = Math.round(buf.readUInt32BE(dimOffset) / 65536);
            const height = Math.round(buf.readUInt32BE(dimOffset + 4) / 65536);
            if (width > 0 && height > 0) result = { width, height };
          }
        } else if (type === 'moov' || type === 'trak') {
          walk(offset + headerSize, offset + size);
        }

        offset += size;
      }
    };

    walk(0, buf.length);
    return result;
  } catch {
    return null;
  }
};

const extractRawEmbeds = (
  markdown: string,
): Array<{ url: string; alt: string }> => {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/~~~[\s\S]*?~~~/g, '')
    .replace(/`[^`\n]*`/g, '');

  const found: Array<{ index: number; url: string; alt: string }> = [];

  const mdImageRe = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;
  for (const match of stripped.matchAll(mdImageRe)) {
    found.push({
      index: match.index ?? 0,
      alt: (match[1] ?? '').trim(),
      url: match[2] ?? '',
    });
  }

  const htmlTagRe = /<(img|video|source)\b[^>]*>/gi;
  for (const match of stripped.matchAll(htmlTagRe)) {
    const tag = match[0];
    const srcMatch = /\bsrc=["']([^"']+)["']/i.exec(tag);
    if (!srcMatch?.[1]) continue;
    const altMatch = /\balt=["']([^"']*)["']/i.exec(tag);
    found.push({
      index: match.index ?? 0,
      alt: (altMatch?.[1] ?? '').trim(),
      url: srcMatch[1],
    });
  }

  found.sort((a, b) => a.index - b.index);

  const seen = new Set<string>();
  const unique: Array<{ url: string; alt: string }> = [];
  for (const item of found) {
    const key = item.url.split(/[?#]/)[0] ?? item.url;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push({ url: item.url, alt: item.alt });
  }
  return unique;
};

const resolveImageModule = (
  slug: string,
  relPath: string,
): ImageMetadata | null =>
  blogImageModules[`../content/blog/${slug}/${relPath}`]?.default ?? null;

/**
 * Extract blog media previews in document order for `/blog` index cards.
 * Static images are resized to lightweight WebP thumbnails preserving aspect
 * ratio; GIFs stay untouched so animation plays natively; videos link with
 * `#t=0.5` so browsers paint a frame even without a separate poster file.
 */
export const getBlogMediaPreviews = async (
  body: string | undefined,
  slug: string,
): Promise<BlogMediaPreview[]> => {
  if (!body) return [];

  const rawEmbeds = extractRawEmbeds(body);
  const previews: BlogMediaPreview[] = [];
  const blogPostDir = path.resolve(process.cwd(), 'src/content/blog', slug);

  for (const { url, alt } of rawEmbeds) {
    const relPath = normalizeRelativePath(url);

    if (!relPath) {
      if (/^https?:\/\//i.test(url)) {
        const ext = getExtension(url);
        if (VIDEO_EXTENSIONS.has(ext)) {
          previews.push({ type: 'video', src: `${url}#t=0.5`, alt });
        } else if (GIF_EXTENSIONS.has(ext)) {
          previews.push({ type: 'gif', src: url, alt });
        } else {
          previews.push({ type: 'image', src: url, alt });
        }
      }
      continue;
    }

    const ext = getExtension(relPath);

    if (VIDEO_EXTENSIONS.has(ext)) {
      const basePath = relPath.slice(0, -ext.length);
      let poster: string | undefined;
      for (const posterExt of POSTER_EXTENSIONS) {
        const posterMeta = resolveImageModule(slug, `${basePath}${posterExt}`);
        if (posterMeta) {
          const optimizedPoster = await getImage({
            src: posterMeta,
            width: 320,
            format: 'webp',
            quality: 82,
          });
          poster = optimizedPoster.src;
          break;
        }
      }

      const dims =
        ext === '.mp4' || ext === '.mov' || ext === '.m4v'
          ? await readMp4Dimensions(path.join(blogPostDir, relPath))
          : null;

      previews.push({
        type: 'video',
        src: `/blog/${slug}/${encodeRelativePath(relPath)}#t=0.5`,
        alt,
        width: dims?.width,
        height: dims?.height,
        poster,
      });
      continue;
    }

    if (GIF_EXTENSIONS.has(ext)) {
      const gifMeta = resolveImageModule(slug, relPath);
      if (!gifMeta) continue;
      previews.push({
        type: 'gif',
        src: gifMeta.src,
        alt,
        width: gifMeta.width,
        height: gifMeta.height,
      });
      continue;
    }

    if (IMAGE_EXTENSIONS.has(ext)) {
      const imgMeta = resolveImageModule(slug, relPath);
      if (!imgMeta) continue;
      if (ext === '.svg') {
        previews.push({
          type: 'image',
          src: imgMeta.src,
          alt,
          width: imgMeta.width,
          height: imgMeta.height,
        });
      } else {
        const optimized = await getImage({
          src: imgMeta,
          width: Math.min(imgMeta.width, 320),
          format: 'webp',
          quality: 82,
        });
        previews.push({
          type: 'image',
          src: optimized.src,
          alt,
          width: optimized.attributes.width
            ? Number(optimized.attributes.width)
            : imgMeta.width,
          height: optimized.attributes.height
            ? Number(optimized.attributes.height)
            : imgMeta.height,
        });
      }
    }
  }

  return previews;
};
