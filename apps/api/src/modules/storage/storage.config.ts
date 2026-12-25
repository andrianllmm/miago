import { S3Client } from '@aws-sdk/client-s3';
import { env } from '../../config/env.js';
import { StorageNotConfiguredError } from './storage.errors.js';

interface Storage {
  client: S3Client;
  bucket: string;
}

let storage: Storage | undefined;

export function getStorage(): Storage {
  if (storage) return storage;

  const {
    STORAGE_ENDPOINT: endpoint,
    STORAGE_REGION: region,
    STORAGE_BUCKET: bucket,
    STORAGE_ACCESS_KEY_ID: accessKeyId,
    STORAGE_SECRET_ACCESS_KEY: secretAccessKey,
  } = env;

  if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey) {
    throw new StorageNotConfiguredError();
  }

  storage = {
    client: new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      // Path-style URLs work across S3-compatible providers.
      forcePathStyle: true,
    }),
    bucket,
  };

  return storage;
}
