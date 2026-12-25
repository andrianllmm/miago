import { Router } from 'express';
import validate from 'express-zod-safe';
import z from 'zod';

import { requireAuth } from '../../common/middleware/auth.middleware.js';
import { requireRole } from '../../common/middleware/rbac.middleware.js';
import {
  createStoreItemSchema,
  imageUploadRequestSchema,
  storeItemsQuerySchema,
  updateStoreItemSchema,
} from '@repo/api';
import { StoreItemsController } from './store-items.controller.js';

const router = Router();
const controller = new StoreItemsController();

const storeItemParamsSchema = z.object({
  itemId: z.uuid(),
});

router.get('/', validate({ query: storeItemsQuerySchema }), controller.getAll);

router.get('/:itemId', validate({ params: storeItemParamsSchema }), controller.getById);

router.post(
  '/image-uploads',
  requireAuth,
  requireRole('vendor'),
  validate({ body: imageUploadRequestSchema }),
  controller.createImageUpload,
);

router.post(
  '/',
  requireAuth,
  requireRole('vendor'),
  validate({ body: createStoreItemSchema }),
  controller.create,
);

router.patch(
  '/:itemId',
  requireAuth,
  requireRole('vendor'),
  validate({ params: storeItemParamsSchema, body: updateStoreItemSchema }),
  controller.update,
);

router.delete(
  '/:itemId',
  requireAuth,
  requireRole('vendor'),
  validate({
    params: z.object({
      itemId: z.uuid(),
    }),
  }),
  controller.delete,
);

export default router;
