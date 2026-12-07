import { DataSource } from 'typeorm';

export async function migrateCategoryPosition(
  dataSource: DataSource,
): Promise<void> {
  const [table] = await dataSource.query(`
    SELECT to_regclass('public.categories') IS NOT NULL AS "exists"
  `);
  if (!table?.exists) return;

  const columns: Array<{ column_name: string }> = await dataSource.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'categories'
  `);
  if (columns.some(({ column_name }) => column_name === 'position')) return;

  await dataSource.query(`
    ALTER TABLE public.categories
      ADD COLUMN "position" integer NOT NULL DEFAULT 0
  `);
  await dataSource.query(`
    WITH ranked_categories AS (
      SELECT id, ROW_NUMBER() OVER (ORDER BY id DESC)::integer AS position
      FROM public.categories
    )
    UPDATE public.categories AS category
    SET "position" = ranked_categories.position
    FROM ranked_categories
    WHERE category.id = ranked_categories.id
  `);
}
