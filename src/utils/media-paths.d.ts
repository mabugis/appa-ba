export const VIDEO_EXTENSIONS: Set<string>;
export function getExtension(filePath: string): string;
export function isRelativeMediaUrl(url: string): boolean;
export function normalizeRelativePath(rawUrl: string): string | null;
export function encodeRelativePath(relPath: string): string;
export function toBlogAssetUrl(rawUrl: string, slug: string): string | null;
