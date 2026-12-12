import { DataSource } from 'typeorm';

export async function migrateCmsPageType(
  dataSource: DataSource,
): Promise<void> {
  await dataSource.query(`
    ALTER TABLE IF EXISTS public.cms_pages
      ADD COLUMN IF NOT EXISTS "type" character varying(255) DEFAULT NULL
  `);
}
