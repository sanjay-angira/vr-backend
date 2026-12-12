import { DataSource, EntityManager } from 'typeorm';
import { DiscountType } from '../entities/product/offer.entity';
import {
  chooseBestOfferId,
  migrateOfferTargetRelations,
} from './migrate-offer-target-relations';

describe('migrateOfferTargetRelations', () => {
  it('keeps the offer with the highest savings and uses the lower ID for ties', () => {
    expect(
      chooseBestOfferId(
        [
          { id: 8, discountType: DiscountType.FIXED, discountValue: 30 },
          { id: 2, discountType: DiscountType.FIXED, discountValue: 50 },
        ],
        [100],
      ),
    ).toBe(2);

    expect(
      chooseBestOfferId(
        [
          { id: 8, discountType: DiscountType.FIXED, discountValue: 10 },
          { id: 2, discountType: DiscountType.FIXED, discountValue: 10 },
        ],
        [100],
      ),
    ).toBe(2);
  });

  it('migrates legacy category assignments and drops the junction table', async () => {
    const executed: Array<{ sql: string; parameters?: unknown[] }> = [];
    const manager = {
      query: jest.fn(async (sql: string, parameters?: unknown[]) => {
        executed.push({ sql, parameters });

        if (sql.includes('FROM information_schema.tables')) {
          return [
            { table_name: 'offers' },
            { table_name: 'categories' },
            { table_name: 'product' },
            { table_name: 'product_variants' },
          ];
        }
        if (sql.includes('FROM information_schema.table_constraints')) {
          return sql.includes("ccu.table_name IN ('categories', 'offers')")
            ? [
                {
                  table_name: 'category_offers',
                  column_name: 'categoryId',
                  referenced_table: 'categories',
                },
                {
                  table_name: 'category_offers',
                  column_name: 'offerId',
                  referenced_table: 'offers',
                },
              ]
            : [];
        }
        if (sql.includes('WITH RECURSIVE category_tree')) {
          return [{ targetId: 1, price: 100 }];
        }
        if (sql.includes('FROM public."category_offers"')) {
          return [
            { targetId: 1, offerId: 8 },
            { targetId: 1, offerId: 2 },
          ];
        }
        if (sql.includes('SELECT id, "discountType"')) {
          return [
            {
              id: 8,
              discountType: DiscountType.FIXED,
              discountValue: 30,
            },
            {
              id: 2,
              discountType: DiscountType.FIXED,
              discountValue: 50,
            },
          ];
        }
        if (sql.includes('SELECT EXISTS')) {
          return [{ constraint_exists: true }];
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

    await migrateOfferTargetRelations(dataSource);

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(executed).toContainEqual(
      expect.objectContaining({
        sql: expect.stringContaining('DROP TABLE public."category_offers"'),
      }),
    );
    expect(executed).toContainEqual(
      expect.objectContaining({
        sql: expect.stringContaining('UPDATE public."categories"'),
        parameters: [1, 2],
      }),
    );
    expect(executed).toContainEqual(
      expect.objectContaining({
        sql: expect.stringContaining('($1::integer, $2::integer)'),
        parameters: [1, 2],
      }),
    );
  });
});
