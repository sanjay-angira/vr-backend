import { DataSource } from 'typeorm';

export async function migrateProductPosition(
  dataSource: DataSource,
): Promise<void> {
  const [table] = await dataSource.query(`
    SELECT to_regclass('public.product') IS NOT NULL AS "exists"
  `);
  if (!table?.exists) return;

  const columns: Array<{ column_name: string }> = await dataSource.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'product'
  `);
  if (columns.some(({ column_name }) => column_name === 'position')) return;

  await dataSource.query(`
    ALTER TABLE public.product
      ADD COLUMN "position" integer NOT NULL DEFAULT 0
  `);
  await dataSource.query(`
    WITH ranked_products AS (
      SELECT id, (ROW_NUMBER() OVER (ORDER BY id DESC) * 1000)::integer AS position
      FROM public.product
    )
    UPDATE public.product AS product
    SET "position" = ranked_products.position
    FROM ranked_products
    WHERE product.id = ranked_products.id
  `);
}
