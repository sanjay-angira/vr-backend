import { DataSource } from 'typeorm';

export async function migrateProductMedia(
  dataSource: DataSource,
): Promise<void> {
  await dataSource.query(`
    ALTER TABLE IF EXISTS public.product
      ADD COLUMN IF NOT EXISTS certificate character varying(2048),
      ADD COLUMN IF NOT EXISTS "productVideo" character varying(2048)
  `);
}
