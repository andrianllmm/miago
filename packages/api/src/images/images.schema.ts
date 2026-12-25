import { z } from 'zod';

export const IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const imageUploadRequestSchema = z.object({
  content_type: z.enum(IMAGE_CONTENT_TYPES, 'Only JPEG, PNG, and WebP images are allowed'),
  size: z
    .number()
    .int()
    .positive('Image is empty')
    .max(MAX_IMAGE_SIZE, 'Image must be 5MB or smaller'),
});

export const imageUploadSchema = z.object({
  key: z.string(),
  url: z.url(),
  fields: z.record(z.string(), z.string()),
});

export type ImageContentType = (typeof IMAGE_CONTENT_TYPES)[number];
export type ImageUploadRequest = z.infer<typeof imageUploadRequestSchema>;
export type ImageUpload = z.infer<typeof imageUploadSchema>;
