import { DataSource } from 'typeorm';

const INITIAL_ANNOUNCEMENT = 'Everyday essentials, rooted in tradition.';

export async function migrateAnnouncements(
  dataSource: DataSource,
): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const existing: Array<{ table_exists: boolean }> = await manager.query(
      `SELECT to_regclass($1) IS NOT NULL AS table_exists`,
      ['public.marketing_announcement_bars'],
    );

    await manager.query(`
      CREATE TABLE IF NOT EXISTS public.marketing_announcement_bars (
        id SERIAL PRIMARY KEY,
        message character varying(500) NOT NULL,
        position integer NOT NULL DEFAULT 0,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    if (!existing[0]?.table_exists) {
      await manager.query(
        `
          INSERT INTO public.marketing_announcement_bars
            (message, position, "isActive")
          VALUES ($1, 0, true)
        `,
        [INITIAL_ANNOUNCEMENT],
      );
    }

    await manager.query(`
      CREATE INDEX IF NOT EXISTS "IDX_marketing_announcement_bars_active_position"
      ON public.marketing_announcement_bars ("isActive", position, id)
    `);
  });
}
