import 'server-only';
import { createHash } from 'crypto';
import { env } from '@/config/env';
import { scraperConfig as cfg } from '@/config/scraper.config';
import { fetchBinary } from './http';
import { deleteBlobImages, putBlobImage } from './image-store/blob.store';
import { deleteLocalImages, hasLocalImage, putLocalImage } from './image-store/local.store';

function fileNameFor(url: string, namespace?: string): string {
  const hash = createHash('md5').update(url).digest('hex');
  const ext = url.match(/\.(jpe?g|png|webp)(?:$|\?)/i)?.[1].toLowerCase() ?? 'jpg';
  return namespace ? `${namespace}-${hash}.${ext}` : `${hash}.${ext}`;
}

async function cacheOne(url: string, namespace?: string): Promise<string | null> {
  const name = fileNameFor(url, namespace);

  if (env.blobReadWriteToken) {
    const data = await fetchBinary(url);
    if (!data) return null;
    return putBlobImage(name, data);
  }

  const existing = await hasLocalImage(name);
  if (existing) return existing;

  const data = await fetchBinary(url);
  if (!data) return null;
  return putLocalImage(name, data);
}

/** Downloads images to Vercel Blob (when BLOB_READ_WRITE_TOKEN is set) or local public/uploads. */
export async function cacheImages(urls: string[], namespace?: string): Promise<string[]> {
  const results = await Promise.all(urls.map((u) => cacheOne(u, namespace)));
  return results.filter((p): p is string => p !== null);
}

/** Deletes cached images from Vercel Blob or local disk when no longer referenced. */
export async function removeCachedImages(paths: string[]): Promise<void> {
  if (paths.length === 0) return;

  const remoteUrls = paths.filter((p) => p.startsWith('http'));
  const localPrefix = `${cfg.uploadPublicPath}/`;
  const localPaths = paths.filter((p) => p.startsWith(localPrefix));

  await Promise.all([deleteBlobImages(remoteUrls), deleteLocalImages(localPaths)]);
}
