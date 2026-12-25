import { StoresRepository } from '../stores/stores.repository.js';
import { UniqueIntegrityConstraintViolationError } from 'slonik';
import { StoreItemsRepository, type StoreItemRow } from './store-items.repository.js';
import { ImageStorageService } from '../storage/image-storage.service.js';
import { InvalidImageError } from '../storage/storage.errors.js';
import type {
  CreateStoreItemInput,
  ImageContentType,
  ImageUpload,
  StoreItem,
  StoreItemsQuery,
  UpdateStoreItemInput,
} from '@repo/api';

function getImageFolder(storeId: string) {
  return `items/${storeId}`;
}

export class StoreItemsService {
  private storeItemsRepo: StoreItemsRepository;

  private storesRepo: StoresRepository;

  private images: ImageStorageService;

  constructor(
    storeItemsRepo?: StoreItemsRepository,
    storesRepo?: StoresRepository,
    images?: ImageStorageService,
  ) {
    this.storeItemsRepo = storeItemsRepo ?? new StoreItemsRepository();
    this.storesRepo = storesRepo ?? new StoresRepository();
    this.images = images ?? new ImageStorageService();
  }

  private toStoreItem({ image_key: imageKey, ...item }: StoreItemRow): StoreItem {
    return { ...item, image_url: imageKey ? this.images.getPublicUrl(imageKey) : null };
  }

  /** Verifies the image, then saves the item. An image can belong to only one item. */
  private async saveWithImage<T>(
    storeId: string,
    imageKey: string | undefined,
    save: () => Promise<T>,
  ): Promise<T> {
    if (imageKey) {
      await this.images.assertUploaded(getImageFolder(storeId), imageKey);
    }

    try {
      return await save();
    } catch (error) {
      if (error instanceof UniqueIntegrityConstraintViolationError) {
        throw new InvalidImageError('Image is already used by another item');
      }

      throw error;
    }
  }

  /** The item is already saved, so a failed cleanup must not fail the request. */
  private async deleteUnusedImage(imageKey: string | null) {
    if (!imageKey) return;

    try {
      await this.images.delete(imageKey);
    } catch (error) {
      console.error(`Failed to delete image ${imageKey}`, error);
    }
  }

  private async assertVendorOwnsStore(storeId: string, userId: string) {
    const store = await this.storesRepo.findById(storeId);

    if (!store || store.user_id !== userId) {
      throw new Error('Forbidden');
    }

    return store;
  }

  async getAll(options: StoreItemsQuery = {}) {
    const { storeId, keyword, sortBy, sortOrder, priceMin, priceMax, available } = options;

    if (storeId) {
      const store = await this.storesRepo.findById(storeId);

      if (!store) {
        return null;
      }
    }

    const items = await this.storeItemsRepo.findAll({
      storeId,
      keyword,
      sortBy,
      sortOrder,
      priceMin,
      priceMax,
      available,
    });

    return items.map((item) => this.toStoreItem(item));
  }

  async getById(itemId: string): Promise<StoreItem | null> {
    const item = await this.storeItemsRepo.findById(itemId);

    return item && this.toStoreItem(item);
  }

  async createImageUpload(
    userId: string,
    contentType: ImageContentType,
  ): Promise<ImageUpload | null> {
    const store = await this.storesRepo.findByUserId(userId);
    if (!store) return null;

    return this.images.createUpload(getImageFolder(store.store_id), contentType);
  }

  async create(userId: string, input: CreateStoreItemInput): Promise<StoreItem | null> {
    const store = await this.storesRepo.findByUserId(userId);
    if (!store) return null;

    const item = await this.saveWithImage(store.store_id, input.image_key, () =>
      this.storeItemsRepo.create(store.store_id, input),
    );

    return this.toStoreItem(item);
  }

  async update(
    userId: string,
    itemId: string,
    input: UpdateStoreItemInput,
  ): Promise<StoreItem | null> {
    const item = await this.storeItemsRepo.findById(itemId);
    if (!item) return null;
    await this.assertVendorOwnsStore(item.store_id, userId);

    const isNewImage = input.image_key !== undefined && input.image_key !== item.image_key;
    const updatedItem = await this.saveWithImage(
      item.store_id,
      isNewImage ? input.image_key : undefined,
      () => this.storeItemsRepo.update(itemId, input),
    );
    if (!updatedItem) return null;

    if (isNewImage) await this.deleteUnusedImage(item.image_key);

    return this.toStoreItem(updatedItem);
  }

  async delete(userId: string, itemId: string): Promise<StoreItem | null> {
    const item = await this.storeItemsRepo.findById(itemId);
    if (!item) return null;
    await this.assertVendorOwnsStore(item.store_id, userId);

    const deletedItem = await this.storeItemsRepo.delete(itemId);
    if (!deletedItem) return null;

    await this.deleteUnusedImage(deletedItem.image_key);

    return this.toStoreItem(deletedItem);
  }
}
