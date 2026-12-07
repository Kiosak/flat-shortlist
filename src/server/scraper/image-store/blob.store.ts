import 'server-only';
import { del, put } from '@vercel/blob';
import { env } from '@/config/env';

export async function putBlobImage(name: string, data: Buffer): Promise<string | null> {
  if (!env.blobReadWriteToken) return null;
  try {
    const blob = await put(`apartments/${name}`, data, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return blob.url;
  } catch {
    return null;
  }
}

export async function deleteBlobImages(urls: string[]): Promise<void> {
  if (urls.length === 0 || !env.blobReadWriteToken) return;
  await del(urls).catch(() => {});
}
