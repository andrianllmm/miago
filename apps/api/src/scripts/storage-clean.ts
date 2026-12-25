import { ListObjectsV2Command } from '@aws-sdk/client-s3';
import { sql } from 'slonik';
import { z } from 'zod';
import { getPool } from '../db/pool.js';
import { ImageStorageService } from '../modules/storage/image-storage.service.js';
import { getStorage } from '../modules/storage/storage.config.js';

const ONE_DAY = 24 * 60 * 60 * 1000;

const shouldDelete = process.argv.includes('--delete');
const { client, bucket } = getStorage();
const images = new ImageStorageService();
const pool = await getPool();

// List objects before reading the database, so newly saved images are never treated as unused.
const cutoff = Date.now() - ONE_DAY;
const oldKeys: string[] = [];
let ContinuationToken: string | undefined;

do {
  const page = await client.send(
    new ListObjectsV2Command({ Bucket: bucket, Prefix: 'items/', ContinuationToken }),
  );

  for (const { Key, LastModified } of page.Contents ?? []) {
    if (Key && LastModified && LastModified.getTime() < cutoff) oldKeys.push(Key);
  }

  ContinuationToken = page.NextContinuationToken;
} while (ContinuationToken);

const usedKeys = new Set(
  await pool.anyFirst(sql.type(z.object({ image_key: z.string() }))`
    SELECT image_key FROM store_item WHERE image_key IS NOT NULL
  `),
);
const unusedKeys = oldKeys.filter((key) => !usedKeys.has(key));

for (const key of unusedKeys) {
  if (shouldDelete) await images.delete(key);
  console.log(`${shouldDelete ? 'Deleted' : 'Unused'}: ${key}`);
}

console.log(
  `${unusedKeys.length} of ${oldKeys.length} images older than a day are unused.` +
    (shouldDelete || unusedKeys.length === 0 ? '' : ' Run again with --delete to remove them.'),
);

await pool.end();
