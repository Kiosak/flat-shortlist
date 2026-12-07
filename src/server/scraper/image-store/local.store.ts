import 'server-only';
import fs from 'fs/promises';
import path from 'path';
import { scraperConfig as cfg } from '@/config/scraper.config';

function uploadPath(fileName: string): string {
  return path.join(process.cwd(), 'public', 'uploads', fileName);
}

async function exists(file: string): Promise<boolean> {
  return fs.access(file).then(
    () => true,
    () => false,
  );
}

export async function hasLocalImage(name: string): Promise<string | null> {
  const file = uploadPath(name);
  return (await exists(file)) ? `${cfg.uploadPublicPath}/${name}` : null;
}

export async function putLocalImage(name: string, data: Buffer): Promise<string | null> {
  try {
    const file = uploadPath(name);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, data);
    return `${cfg.uploadPublicPath}/${name}`;
  } catch {
    // Read-only filesystem (e.g. serverless prod) — UI will fall back to remoteImages
    return null;
  }
}

export async function deleteLocalImages(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await Promise.all(paths.map((p) => fs.unlink(uploadPath(path.basename(p))).catch(() => {})));
}
