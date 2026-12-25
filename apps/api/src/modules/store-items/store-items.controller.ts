import type { Request, Response } from 'express';
import type {
  CreateStoreItemInput,
  ImageUploadRequest,
  StoreItemsQuery,
  UpdateStoreItemInput,
} from '@repo/api';
import { StoreItemsService } from './store-items.service.js';
import { AuthRequest } from '../../common/middleware/auth.middleware.js';

function isForbiddenError(error: unknown) {
  return error instanceof Error && error.message === 'Forbidden';
}

export class StoreItemsController {
  private service = new StoreItemsService();

  getAll = async (req: Request<unknown, unknown, unknown, StoreItemsQuery>, res: Response) => {
    try {
      const data = await this.service.getAll({
        storeId: req.query.storeId,
        keyword: req.query.keyword,
        sortBy: req.query.sortBy,
        sortOrder: req.query.sortOrder,
        priceMin: req.query.priceMin,
        priceMax: req.query.priceMax,
        available: req.query.available,
      });

      if (!data) {
        return res.status(404).json({ message: 'Not found' });
      }

      return res.json(data);
    } catch (error) {
      if (isForbiddenError(error)) {
        return res.status(403).json({ message: 'Forbidden' });
      }

      throw error;
    }
  };

  getById = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { itemId } = req.params as { itemId: string };
      const data = await this.service.getById(itemId);

      if (!data) {
        return res.status(404).json({ message: 'Not found' });
      }

      return res.json(data);
    } catch (error) {
      if (isForbiddenError(error)) {
        return res.status(403).json({ message: 'Forbidden' });
      }

      throw error;
    }
  };

  createImageUpload = async (req: Request, res: Response): Promise<Response> => {
    const { user } = req as AuthRequest;
    const { content_type: contentType } = req.body as ImageUploadRequest;
    const upload = await this.service.createImageUpload(user!.id, contentType);

    if (!upload) {
      return res.status(404).json({ message: 'Not found' });
    }

    return res.status(201).json(upload);
  };

  create = async (req: Request, res: Response): Promise<Response> => {
    const { user } = req as AuthRequest;
    const result = await this.service.create(user!.id, req.body as CreateStoreItemInput);

    if (!result) {
      return res.status(404).json({ message: 'Not found' });
    }

    return res.status(201).json(result);
  };

  update = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { user } = req as AuthRequest;
      const { itemId } = req.params as { itemId: string };
      const result = await this.service.update(user!.id, itemId, req.body as UpdateStoreItemInput);

      if (!result) {
        return res.status(404).json({ message: 'Not found' });
      }

      return res.json(result);
    } catch (error) {
      if (isForbiddenError(error)) {
        return res.status(403).json({ message: 'Forbidden' });
      }

      throw error;
    }
  };

  delete = async (req: AuthRequest, res: Response): Promise<Response> => {
    try {
      const { itemId } = req.params as { itemId: string };
      const result = await this.service.delete(req.user!.id, itemId);

      if (!result) {
        return res.status(404).json({ message: 'Not found' });
      }

      return res.status(204).send();
    } catch (error) {
      if (isForbiddenError(error)) {
        return res.status(403).json({ message: 'Forbidden' });
      }

      throw error;
    }
  };
}
