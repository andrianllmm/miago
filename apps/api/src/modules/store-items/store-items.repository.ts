import { sql } from 'slonik';
import { z } from 'zod';
import { getPool } from '../../db/pool.js';
import {
  storeItemSchema,
  StoreItemsQuery,
  type CreateStoreItemInput,
  type UpdateStoreItemInput,
} from '@repo/api';

const storeItemRowSchema = storeItemSchema
  .omit({ image_url: true })
  .extend({ image_key: z.string().nullable() });

export type StoreItemRow = z.infer<typeof storeItemRowSchema>;

export class StoreItemsRepository {
  async findAll(options: StoreItemsQuery = {}): Promise<StoreItemRow[]> {
    const pool = await getPool();
    const {
      storeId,
      keyword,
      sortBy = 'created_at',
      sortOrder = 'desc',
      priceMin,
      priceMax,
      available,
    } = options;

    const normalizedStoreId = storeId ?? null;
    const normalizedKeyword = keyword?.trim() ? keyword.trim() : null;
    const normalizedPriceMin = typeof priceMin === 'number' ? priceMin : null;
    const normalizedPriceMax = typeof priceMax === 'number' ? priceMax : null;
    const normalizedAvailable = typeof available === 'boolean' ? available : null;
    const sortDirection = sortOrder === 'asc' ? sql.fragment`ASC` : sql.fragment`DESC`;

    const orderByClause =
      sortBy === 'name'
        ? sql.fragment`name ${sortDirection}, created_at DESC`
        : sortBy === 'price'
          ? sql.fragment`price ${sortDirection}, created_at DESC`
          : sql.fragment`created_at ${sortDirection}, name ASC`;

    const rows = await pool.any(sql.type(storeItemRowSchema)`
      SELECT
        store_item_id,
        store_id,
        name,
        description,
        price,
        COALESCE(is_available, true) AS is_available,
        image_key,
        created_at
      FROM store_item
      WHERE (${normalizedStoreId}::uuid IS NULL OR store_id = ${normalizedStoreId})
        AND (
          ${normalizedKeyword}::text IS NULL
          OR name ILIKE '%' || ${normalizedKeyword} || '%'
          OR COALESCE(description, '') ILIKE '%' || ${normalizedKeyword} || '%'
        )
        AND (${normalizedPriceMin}::numeric IS NULL OR price >= ${normalizedPriceMin})
        AND (${normalizedPriceMax}::numeric IS NULL OR price <= ${normalizedPriceMax})
        AND (${normalizedAvailable}::boolean IS NULL OR is_available = ${normalizedAvailable})
      ORDER BY ${orderByClause}
    `);

    return rows as StoreItemRow[];
  }

  async findById(itemId: string): Promise<StoreItemRow | null> {
    const pool = await getPool();

    const row = await pool.maybeOne(sql.type(storeItemRowSchema)`
      SELECT
        store_item_id,
        store_id,
        name,
        description,
        price,
        COALESCE(is_available, true) AS is_available,
        image_key,
        created_at
      FROM store_item
      WHERE store_item_id = ${itemId}
    `);

    return row as StoreItemRow | null;
  }

  async create(storeId: string, input: CreateStoreItemInput): Promise<StoreItemRow> {
    const pool = await getPool();

    const row = await pool.one(sql.type(storeItemRowSchema)`
      INSERT INTO store_item (
        store_id,
        name,
        description,
        price,
        is_available,
        image_key
      )
      VALUES (
        ${storeId},
        ${input.name},
        ${input.description ?? null},
        ${input.price},
        ${input.is_available ?? true},
        ${input.image_key ?? null}
      )
      RETURNING
        store_item_id,
        store_id,
        name,
        description,
        price,
        COALESCE(is_available, true) AS is_available,
        image_key,
        created_at
    `);

    return row as StoreItemRow;
  }

  async update(itemId: string, input: UpdateStoreItemInput): Promise<StoreItemRow | null> {
    const pool = await getPool();

    const row = await pool.maybeOne(sql.type(storeItemRowSchema)`
      UPDATE store_item
      SET
        name = COALESCE(${input.name ?? null}, name),
        description = COALESCE(${input.description ?? null}, description),
        price = COALESCE(${input.price ?? null}, price),
        is_available = COALESCE(${input.is_available ?? null}, is_available),
        image_key = COALESCE(${input.image_key ?? null}, image_key)
      WHERE store_item_id = ${itemId}
      RETURNING
        store_item_id,
        store_id,
        name,
        description,
        price,
        COALESCE(is_available, true) AS is_available,
        image_key,
        created_at
    `);

    return row as StoreItemRow | null;
  }

  async delete(itemId: string): Promise<StoreItemRow | null> {
    const pool = await getPool();

    const row = await pool.maybeOne(sql.type(storeItemRowSchema)`
      DELETE FROM store_item
      WHERE store_item_id = ${itemId}
      RETURNING
        store_item_id,
        store_id,
        name,
        description,
        price,
        COALESCE(is_available, true) AS is_available,
        image_key,
        created_at
    `);

    return row as StoreItemRow | null;
  }
}
