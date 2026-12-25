import { PutBucketCorsCommand } from '@aws-sdk/client-s3';
import { env } from '../config/env.js';
import { getStorage } from '../modules/storage/storage.config.js';

const { client, bucket } = getStorage();

await client.send(
  new PutBucketCorsCommand({
    Bucket: bucket,
    CORSConfiguration: {
      CORSRules: [
        {
          AllowedOrigins: [env.WEB_URL],
          AllowedMethods: ['POST', 'GET', 'HEAD'],
          AllowedHeaders: ['*'],
          MaxAgeSeconds: 3600,
        },
      ],
    },
  }),
);

console.log(`${bucket} now accepts browser uploads from ${env.WEB_URL} only.`);
