import { randomUUID, timingSafeEqual } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import SftpClient from 'ssh2-sftp-client';
import sharp from 'sharp';

const localProductDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads', 'products');

type RemoteMediaConfig = {
  host: string;
  port: number;
  username: string;
  privateKey: Buffer;
  hostKeySha256: Buffer;
  remoteDir: string;
  publicUrl: string;
};

function getRemoteMediaConfig(): RemoteMediaConfig | null {
  const host = process.env.MEDIA_SFTP_HOST?.trim();
  const portValue = process.env.MEDIA_SFTP_PORT?.trim();
  const username = process.env.MEDIA_SFTP_USERNAME?.trim();
  const privateKeyValue = process.env.MEDIA_SFTP_PRIVATE_KEY_B64?.trim();
  const hostKeyValue = process.env.MEDIA_SFTP_HOST_SHA256?.trim().toLowerCase();
  const remoteDir = process.env.MEDIA_SFTP_REMOTE_DIR?.trim();
  const publicUrl = process.env.MEDIA_PUBLIC_URL?.trim();
  const configured = Boolean(host || portValue || username || privateKeyValue || hostKeyValue || remoteDir || publicUrl);

  if (!configured) return null;
  if (!host || !username || !privateKeyValue || !hostKeyValue || !remoteDir || !publicUrl) {
    throw new Error('All MEDIA_SFTP_* settings and MEDIA_PUBLIC_URL must be configured together');
  }
  if (!/^[0-9a-f]{64}$/.test(hostKeyValue)) {
    throw new Error('MEDIA_SFTP_HOST_SHA256 must be a 64-character SHA-256 hex fingerprint');
  }

  const publicBase = new URL(publicUrl);
  if (publicBase.protocol !== 'https:') {
    throw new Error('MEDIA_PUBLIC_URL must use HTTPS');
  }

  const privateKey = Buffer.from(privateKeyValue, 'base64');
  if (!privateKey.toString('utf8').includes('PRIVATE KEY')) {
    throw new Error('MEDIA_SFTP_PRIVATE_KEY_B64 must contain a base64-encoded private key');
  }
  const port = portValue ? Number(portValue) : 22;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('MEDIA_SFTP_PORT must be a valid TCP port');
  }

  return {
    host,
    port,
    username,
    privateKey,
    hostKeySha256: Buffer.from(hostKeyValue, 'hex'),
    remoteDir: path.posix.resolve(remoteDir),
    publicUrl: publicUrl.replace(/\/+$/, ''),
  };
}

export function productImageUrl(storedUrl: string): string {
  if (/^https?:\/\//i.test(storedUrl)) return storedUrl;

  const filename = path.basename(storedUrl);
  const publicUrl = process.env.MEDIA_PUBLIC_URL?.trim().replace(/\/+$/, '');
  return publicUrl
    ? `${publicUrl}/products/${encodeURIComponent(filename)}`
    : `/uploads/products/${filename}`;
}

export async function storeProductImages(files: Express.Multer.File[]): Promise<string[]> {
  if (files.length === 0) return [];

  const remote = getRemoteMediaConfig();
  await fs.mkdir(localProductDir, { recursive: true });

  const stored: string[] = [];
  const client = remote ? new SftpClient() : null;
  let connected = false;
  try {
    if (remote && client) {
      await client.connect({
        host: remote.host,
        port: remote.port,
        username: remote.username,
        privateKey: remote.privateKey,
        hostHash: 'sha256',
        hostVerifier: (fingerprint: string) => {
          const actual = Buffer.from(fingerprint, 'hex');
          return actual.length === remote.hostKeySha256.length &&
            timingSafeEqual(actual, remote.hostKeySha256);
        },
        readyTimeout: 15000,
      });
      connected = true;
      await client.mkdir(remote.remoteDir, true);
    }

    for (const file of files) {
      const filename = `${randomUUID()}.webp`;
      try {
        const image = await sharp(file.path)
          .rotate()
          .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82, effort: 5 })
          .toBuffer();

        if (remote && client) {
          await client.put(image, path.posix.join(remote.remoteDir, filename));
          stored.push(`${remote.publicUrl}/products/${filename}`);
        } else {
          await fs.writeFile(path.join(localProductDir, filename), image, { flag: 'wx' });
          stored.push(filename);
        }
      } finally {
        try {
          await fs.unlink(file.path);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
            console.error('Failed to remove temporary product image', error);
          }
        }
      }
    }
  } finally {
    if (client && connected) await client.end();
  }

  return stored;
}
