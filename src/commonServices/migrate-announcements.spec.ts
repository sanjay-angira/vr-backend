import { DataSource, EntityManager } from 'typeorm';
import { migrateAnnouncements } from './migrate-announcements';

describe('migrateAnnouncements', () => {
  it('creates the table and seeds the existing storefront message on first run', async () => {
    const executed: Array<{ sql: string; parameters?: unknown[] }> = [];
    const manager = {
      query: jest.fn(async (sql: string, parameters?: unknown[]) => {
        executed.push({ sql, parameters });
        if (sql.includes('to_regclass')) {
          return [{ table_exists: false }];
        }
        return [];
      }),
    };
    const dataSource = {
      transaction: jest.fn(
        async (
          callback: (transactionManager: EntityManager) => Promise<void>,
        ) => callback(manager as unknown as EntityManager),
      ),
    } as unknown as DataSource;

    await migrateAnnouncements(dataSource);

    expect(executed).toContainEqual(
      expect.objectContaining({
        sql: expect.stringContaining(
          'CREATE TABLE IF NOT EXISTS public.marketing_announcement_bars',
        ),
      }),
    );
    expect(executed).toContainEqual(
      expect.objectContaining({
        sql: expect.stringContaining(
          'INSERT INTO public.marketing_announcement_bars',
        ),
        parameters: ['Everyday essentials, rooted in tradition.'],
      }),
    );
  });

  it('does not re-seed the default message on later starts', async () => {
    const executed: Array<{ sql: string; parameters?: unknown[] }> = [];
    const manager = {
      query: jest.fn(async (sql: string, parameters?: unknown[]) => {
        executed.push({ sql, parameters });
        if (sql.includes('to_regclass')) {
          return [{ table_exists: true }];
        }
        return [];
      }),
    };
    const dataSource = {
      transaction: jest.fn(
        async (
          callback: (transactionManager: EntityManager) => Promise<void>,
        ) => callback(manager as unknown as EntityManager),
      ),
    } as unknown as DataSource;

    await migrateAnnouncements(dataSource);

    expect(executed.some((query) => query.sql.includes('INSERT INTO'))).toBe(
      false,
    );
  });
});
