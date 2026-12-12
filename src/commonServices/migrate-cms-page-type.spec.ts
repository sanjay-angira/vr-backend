import { DataSource } from 'typeorm';
import { migrateCmsPageType } from './migrate-cms-page-type';

describe('migrateCmsPageType', () => {
  it('adds the nullable page type column when absent', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    const dataSource = { query } as unknown as DataSource;

    await migrateCmsPageType(dataSource);

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'ADD COLUMN IF NOT EXISTS "type" character varying(255) DEFAULT NULL',
      ),
    );
    expect(query.mock.calls[0][0]).toContain(
      'ALTER TABLE IF EXISTS public.cms_pages',
    );
  });
});
