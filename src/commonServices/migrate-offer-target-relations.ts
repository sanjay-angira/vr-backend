import { DataSource, EntityManager } from 'typeorm';
import { DiscountType } from '../entities/product/offer.entity';

type LegacyRelation = {
  tableName: string;
  targetColumn: string;
  offerColumn: string;
};

type OfferCandidate = {
  id: number;
  discountType: DiscountType;
  discountValue: number | string;
};

type RelationRow = {
  table_name: string;
  column_name: string;
  referenced_table: string;
  column_count: number | string;
  foreign_key_count: number | string;
};

type TargetPrices = Map<number, number[]>;

const OFFER_TARGETS = ['categories', 'product', 'product_variants'] as const;
type OfferTargetTable = (typeof OFFER_TARGETS)[number];

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

function roundMoney(value: number): number {
  return Number(value.toFixed(2));
}

function ceilDisplayMrp(value: number): number {
  const rounded = roundMoney(value);
  return Number.isInteger(rounded) ? rounded : Math.ceil(rounded / 10) * 10;
}

function discountForPrice(price: number, offer: OfferCandidate): number {
  const discountValue = Number(offer.discountValue);
  if (
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isFinite(discountValue)
  ) {
    return 0;
  }

  if (offer.discountType === DiscountType.PERCENTAGE) {
    if (discountValue <= 0 || discountValue >= 100) return 0;
    return roundMoney(
      ceilDisplayMrp(price / (1 - discountValue / 100)) - price,
    );
  }

  if (offer.discountType === DiscountType.FIXED && discountValue > 0) {
    return roundMoney(ceilDisplayMrp(price + discountValue) - price);
  }

  return 0;
}

export function chooseBestOfferId(
  offers: OfferCandidate[],
  prices: number[],
): number | null {
  if (!offers.length) return null;

  let bestOfferId: number | null = null;
  let bestDiscount = -1;

  for (const offer of offers) {
    const totalDiscount = prices.reduce(
      (total, price) => total + discountForPrice(price, offer),
      0,
    );

    if (
      totalDiscount > bestDiscount ||
      (totalDiscount === bestDiscount &&
        (bestOfferId === null || offer.id < bestOfferId))
    ) {
      bestOfferId = offer.id;
      bestDiscount = totalDiscount;
    }
  }

  return bestOfferId;
}

async function findLegacyRelation(
  manager: EntityManager,
  targetTable: OfferTargetTable,
): Promise<LegacyRelation | null> {
  const rows: RelationRow[] = await manager.query(
    `
    SELECT
      source_table.relname AS table_name,
      source_column.attname AS column_name,
      referenced_table.relname AS referenced_table,
      (
        SELECT COUNT(*)
        FROM pg_attribute AS source_columns
        WHERE source_columns.attrelid = source_table.oid
          AND source_columns.attnum > 0
          AND NOT source_columns.attisdropped
      ) AS column_count,
      (
        SELECT COUNT(*)
        FROM pg_constraint AS source_foreign_keys
        WHERE source_foreign_keys.conrelid = source_table.oid
          AND source_foreign_keys.contype = 'f'
      ) AS foreign_key_count
    FROM pg_constraint AS foreign_key
    INNER JOIN pg_class AS source_table
      ON source_table.oid = foreign_key.conrelid
    INNER JOIN pg_namespace AS source_schema
      ON source_schema.oid = source_table.relnamespace
    INNER JOIN pg_class AS referenced_table
      ON referenced_table.oid = foreign_key.confrelid
    INNER JOIN pg_namespace AS referenced_schema
      ON referenced_schema.oid = referenced_table.relnamespace
    INNER JOIN pg_attribute AS source_column
      ON source_column.attrelid = foreign_key.conrelid
      AND source_column.attnum = foreign_key.conkey[1]
    WHERE foreign_key.contype = 'f'
      AND source_schema.nspname = 'public'
      AND referenced_schema.nspname = 'public'
      AND referenced_table.relname = ANY($1::text[])
      AND array_length(foreign_key.conkey, 1) = 1
      AND array_length(foreign_key.confkey, 1) = 1
    `,
    [[targetTable, 'offers']],
  );

  const relations = new Map<
    string,
    {
      targetColumn?: string;
      offerColumn?: string;
      columnCount: number;
      foreignKeyCount: number;
    }
  >();

  for (const row of rows) {
    if (row.table_name === targetTable || row.table_name === 'offers') continue;
    const relation = relations.get(row.table_name) ?? {
      columnCount: Number(row.column_count),
      foreignKeyCount: Number(row.foreign_key_count),
    };
    if (row.referenced_table === targetTable) {
      relation.targetColumn = row.column_name;
    } else if (row.referenced_table === 'offers') {
      relation.offerColumn = row.column_name;
    }
    relations.set(row.table_name, relation);
  }

  for (const [tableName, relation] of relations) {
    if (
      relation.targetColumn &&
      relation.offerColumn &&
      relation.columnCount === 2 &&
      relation.foreignKeyCount === 2
    ) {
      return {
        tableName,
        targetColumn: relation.targetColumn,
        offerColumn: relation.offerColumn,
      };
    }
  }

  return null;
}

async function loadTargetPrices(
  manager: EntityManager,
  targetTable: OfferTargetTable,
  tables: Set<string>,
): Promise<TargetPrices> {
  let rows: Array<{ targetId: number | string; price: number | string | null }>;

  if (targetTable === 'product_variants') {
    rows = await manager.query(`
      SELECT id AS "targetId", price
      FROM public.product_variants
    `);
  } else if (targetTable === 'product') {
    if (!tables.has('product_variants')) return new Map();
    rows = await manager.query(`
      SELECT "productId" AS "targetId", price
      FROM public.product_variants
      WHERE "productId" IS NOT NULL
    `);
  } else {
    if (!tables.has('product') || !tables.has('product_variants')) {
      return new Map();
    }
    rows = await manager.query(`
      WITH RECURSIVE category_tree(root_id, category_id) AS (
        SELECT id, id
        FROM public.categories
        UNION
        SELECT category_tree.root_id, child.id
        FROM public.categories AS child
        INNER JOIN category_tree
          ON child."parentId" = category_tree.category_id
      )
      SELECT category_tree.root_id AS "targetId", variant.price
      FROM category_tree
      INNER JOIN public.product AS product
        ON product."categoryId" = category_tree.category_id
      INNER JOIN public.product_variants AS variant
        ON variant."productId" = product.id
    `);
  }

  const prices = new Map<number, number[]>();
  for (const row of rows) {
    const targetId = Number(row.targetId);
    const price = Number(row.price);
    if (!Number.isFinite(targetId) || !Number.isFinite(price) || price <= 0) {
      continue;
    }
    const targetPrices = prices.get(targetId) ?? [];
    targetPrices.push(price);
    prices.set(targetId, targetPrices);
  }

  return prices;
}

async function ensureOfferForeignKey(
  manager: EntityManager,
  targetTable: OfferTargetTable,
) {
  const constraintName = `FK_${targetTable}_offerId_offers`;
  const existing: Array<{ constraint_exists: boolean }> = await manager.query(
    `
      SELECT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = $1
          AND conrelid = to_regclass($2)
      ) AS constraint_exists
    `,
    [constraintName, `public.${targetTable}`],
  );

  if (!existing[0]?.constraint_exists) {
    await manager.query(`
      ALTER TABLE public.${quoteIdentifier(targetTable)}
        ADD CONSTRAINT ${quoteIdentifier(constraintName)}
        FOREIGN KEY ("offerId")
        REFERENCES public.offers(id)
        ON DELETE SET NULL
    `);
  }

  await manager.query(`
    CREATE INDEX IF NOT EXISTS ${quoteIdentifier(`IDX_${targetTable}_offerId`)}
    ON public.${quoteIdentifier(targetTable)} ("offerId")
  `);
}

async function migrateTargetRelation(
  manager: EntityManager,
  targetTable: OfferTargetTable,
  relation: LegacyRelation,
  prices: TargetPrices,
) {
  const table = quoteIdentifier(relation.tableName);
  const targetColumn = quoteIdentifier(relation.targetColumn);
  const offerColumn = quoteIdentifier(relation.offerColumn);
  const links: Array<{ targetId: number | string; offerId: number | string }> =
    await manager.query(`
      SELECT ${targetColumn} AS "targetId", ${offerColumn} AS "offerId"
      FROM public.${table}
    `);

  const groupedOffers = new Map<number, Set<number>>();
  for (const link of links) {
    const targetId = Number(link.targetId);
    const offerId = Number(link.offerId);
    if (!Number.isFinite(targetId) || !Number.isFinite(offerId)) continue;
    const targetOffers = groupedOffers.get(targetId) ?? new Set<number>();
    targetOffers.add(offerId);
    groupedOffers.set(targetId, targetOffers);
  }

  const offerIds = Array.from(
    new Set(Array.from(groupedOffers.values()).flatMap((ids) => [...ids])),
  );
  if (offerIds.length) {
    const offers: OfferCandidate[] = await manager.query(
      `
        SELECT id, "discountType", "discountValue"
        FROM public.offers
        WHERE id = ANY($1::integer[])
      `,
      [offerIds],
    );
    const offersById = new Map(
      offers.map((offer) => [Number(offer.id), offer]),
    );

    if (offersById.size !== offerIds.length) {
      throw new Error(
        `Cannot migrate ${targetTable} offer assignments: an assigned offer does not exist`,
      );
    }

    const assignments: Array<{ targetId: number; offerId: number }> = [];
    for (const [targetId, linkedOfferIds] of groupedOffers) {
      const candidates = [...linkedOfferIds]
        .map((offerId) => offersById.get(offerId))
        .filter((offer): offer is OfferCandidate => Boolean(offer));
      const offerId = chooseBestOfferId(candidates, prices.get(targetId) ?? []);
      if (offerId !== null) assignments.push({ targetId, offerId });
    }

    for (let offset = 0; offset < assignments.length; offset += 500) {
      const batch = assignments.slice(offset, offset + 500);
      const parameters: number[] = [];
      const values = batch
        .map(({ targetId, offerId }, index) => {
          parameters.push(targetId, offerId);
          const parameter = index * 2;
          return `($${parameter + 1}::integer, $${parameter + 2}::integer)`;
        })
        .join(', ');

      await manager.query(
        `
          UPDATE public.${quoteIdentifier(targetTable)} AS target
          SET "offerId" = assignment.offer_id
          FROM (VALUES ${values}) AS assignment(target_id, offer_id)
          WHERE target.id = assignment.target_id
            AND target."offerId" IS NULL
        `,
        parameters,
      );
    }
  }

  await manager.query(`DROP TABLE public.${table}`);
}

export async function migrateOfferTargetRelations(
  dataSource: DataSource,
): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const existingRows: Array<{ table_name: string }> = await manager.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('offers', 'categories', 'product', 'product_variants')
    `);
    const tables = new Set(existingRows.map(({ table_name }) => table_name));
    if (!tables.has('offers')) return;

    for (const targetTable of OFFER_TARGETS) {
      if (tables.has(targetTable)) {
        await manager.query(`
          ALTER TABLE public.${quoteIdentifier(targetTable)}
            ADD COLUMN IF NOT EXISTS "offerId" integer
        `);
      }
    }

    for (const targetTable of OFFER_TARGETS) {
      if (!tables.has(targetTable)) continue;
      const relation = await findLegacyRelation(manager, targetTable);
      if (relation) {
        const prices = await loadTargetPrices(manager, targetTable, tables);
        await migrateTargetRelation(manager, targetTable, relation, prices);
      }
      await ensureOfferForeignKey(manager, targetTable);
    }
  });
}
