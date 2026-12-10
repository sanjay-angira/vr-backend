import { DataSource } from 'typeorm';

export async function migrateProductVariantTags(
  dataSource: DataSource,
): Promise<void> {
  await dataSource.query(`
    ALTER TABLE IF EXISTS public.product_variants
      ADD COLUMN IF NOT EXISTS "productVariantTags" text
  `);
}
