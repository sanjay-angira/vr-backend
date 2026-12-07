import { DataSource } from 'typeorm';

export async function removeCmsSections(dataSource: DataSource): Promise<void> {
  for (const table of [
    'product',
    'categories',
    'blog_posts',
    'offers',
    'faqs',
    'reviews',
    'banners',
  ]) {
    await dataSource.query(
      `ALTER TABLE IF EXISTS public."${table}" DROP COLUMN IF EXISTS "sectionId" CASCADE`,
    );
  }

  await dataSource.query(
    'DROP TABLE IF EXISTS public.cms_section_products CASCADE',
  );
  await dataSource.query('DROP TABLE IF EXISTS public.cms_sections CASCADE');
  await dataSource.query(
    'DROP TYPE IF EXISTS public.cms_sections_type_enum',
  );
}
