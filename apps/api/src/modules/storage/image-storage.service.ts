import { randomUUID } from 'node:crypto';
import { DeleteObjectCommand, GetObjectCommand, S3ServiceException } from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { MAX_IMAGE_SIZE, type ImageContentType, type ImageUpload } from '@repo/api';
import { env } from '../../config/env.js';
import { getStorage } from './storage.config.js';
import { InvalidImageError } from './storage.errors.js';

const UPLOAD_EXPIRY_SECONDS = 5 * 60;
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const SIGNATURE_LENGTH = 12;

const EXTENSIONS: Record<ImageContentType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const FILE_NAME_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

function detectExtension(bytes: Uint8Array): string | null {
  const buffer = Buffer.from(bytes);

  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';

  if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';

  if (
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

/** Stores public images. Each caller owns a folder, such as `items/<store id>`. */
export class ImageStorageService {
  async createUpload(folder: string, contentType: ImageContentType): Promise<ImageUpload> {
    const { client, bucket } = getStorage();
    const key = `${folder}/${randomUUID()}.${EXTENSIONS[contentType]}`;

    const { url, fields } = await createPresignedPost(client, {
      Bucket: bucket,
      Key: key,
      Expires: UPLOAD_EXPIRY_SECONDS,
      Fields: { 'Content-Type': contentType, 'Cache-Control': CACHE_CONTROL },
      Conditions: [['content-length-range', 1, MAX_IMAGE_SIZE]],
    });

    return { key, url, fields };
  }

  /** Throws InvalidImageError unless the key is an uploaded image in the folder. */
  async assertUploaded(folder: string, key: string): Promise<void> {
    const fileName = key.startsWith(`${folder}/`) ? key.slice(folder.length + 1) : '';

    if (!FILE_NAME_PATTERN.test(fileName)) {
      throw new InvalidImageError('Invalid image');
    }

    const { size, signature } = await this.readImageStart(key);

    if (size > MAX_IMAGE_SIZE) {
      throw new InvalidImageError('Image must be 5MB or smaller');
    }

    if (detectExtension(signature) !== fileName.split('.')[1]) {
      throw new InvalidImageError('File is not a valid JPEG, PNG, or WebP image');
    }
  }

  async delete(key: string): Promise<void> {
    const { client, bucket } = getStorage();

    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }

  getPublicUrl(key: string): string | null {
    const {
      STORAGE_PUBLIC_URL: publicUrl,
      STORAGE_ENDPOINT: endpoint,
      STORAGE_BUCKET: bucket,
    } = env;

    if (publicUrl) return `${publicUrl.replace(/\/$/, '')}/${key}`;
    if (!endpoint || !bucket) return null;

    return `${endpoint.replace(/\/$/, '')}/${bucket}/${key}`;
  }

  private async readImageStart(key: string) {
    const { client, bucket } = getStorage();

    try {
      const object = await client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
          Range: `bytes=0-${SIGNATURE_LENGTH - 1}`,
        }),
      );
      const signature = (await object.Body?.transformToByteArray()) ?? new Uint8Array();
      // Content-Range looks like "bytes 0-11/2048".
      const size = Number(object.ContentRange?.split('/')[1] ?? object.ContentLength);

      return { size, signature };
    } catch (error) {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) {
        throw new InvalidImageError('Image was not uploaded');
      }

      throw error;
    }
  }
}
