import path from 'node:path';

export const VIDEO_EXTENSIONS = new Set([
  '.mp4',
  '.webm',
  '.mov',
  '.m4v',
  '.ogv',
]);

/** Return the lowercase file extension without query/hash, or an empty string. */
export function getExtension(filePath) {
  const clean = (filePath ?? '').split(/[?#]/)[0];
  return path.posix.extname(clean).toLowerCase();
}

/** Return true for relative URLs (not root-relative, hash-only, or schemed). */
export function isRelativeMediaUrl(url) {
  if (!url) return false;
  if (url.startsWith('/') || url.startsWith('#')) return false;
  return !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(url);
}

/**
 * Normalize a relative media URL into a safe posix path (no leading "./",
 * query/hash, or ".." traversal). Returns null if invalid or non-relative.
 */
export function normalizeRelativePath(rawUrl) {
  const clean = (rawUrl ?? '').split(/[?#]/)[0].trim();
  if (!isRelativeMediaUrl(clean)) return null;

  let decoded = clean;
  try {
    decoded = decodeURIComponent(clean);
  } catch {
    // Preserve raw path when not valid percent-encoding
  }

  const stripped = decoded.replace(/^\.\//, '');
  const normalized = path.posix.normalize(stripped);
  if (
    !normalized ||
    normalized === '.' ||
    normalized.startsWith('..') ||
    path.posix.isAbsolute(normalized)
  ) {
    return null;
  }
  return normalized;
}

/** Encode each segment of a normalized posix path for use in a URL. */
export function encodeRelativePath(relPath) {
  return relPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

/** Build the public `/blog/<slug>/<file>` URL for a relative post asset. */
export function toBlogAssetUrl(rawUrl, slug) {
  const relPath = normalizeRelativePath(rawUrl);
  if (!relPath) return null;
  return `/blog/${slug}/${encodeRelativePath(relPath)}`;
}
