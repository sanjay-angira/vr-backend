import { DataSource } from 'typeorm';
import { migrateCategoryPosition } from './migrate-category-position';

describe('migrateCategoryPosition', () => {
  it('does nothing when the categories table is absent', async () => {
    const query = jest.fn().mockResolvedValue([{ exists: false }]);

    await migrateCategoryPosition({ query } as unknown as DataSource);

    expect(query).toHaveBeenCalledTimes(1);
  });

  it('adds and initializes position only when the column is missing', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ exists: true }])
      .mockResolvedValueOnce([])
      .mockResolvedValue(undefined);

    await migrateCategoryPosition({ query } as unknown as DataSource);

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('ADD COLUMN "position" integer'),
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('ROW_NUMBER() OVER (ORDER BY id DESC)'),
    );
  });

  it('leaves existing position values intact', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ exists: true }])
      .mockResolvedValueOnce([{ column_name: 'position' }]);

    await migrateCategoryPosition({ query } as unknown as DataSource);

    expect(query).toHaveBeenCalledTimes(2);
  });
});
