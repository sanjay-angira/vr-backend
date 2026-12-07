import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { UtilityService } from 'src/commonServices/utility.service';
import { Category } from '../entities/productCategory/category.entity';
import { Product } from '../entities/product/product.entity';
import { ProductsService } from './products.service';

describe('ProductsService reorder', () => {
  const queryBuilder = {
    select: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    getRawMany: jest.fn(),
  };
  const manager = { query: jest.fn() };
  const productsRepo = {
    createQueryBuilder: jest.fn(() => queryBuilder),
    manager: {
      transaction: jest.fn(),
    },
  };

  let service: ProductsService;

  beforeEach(() => {
    jest.clearAllMocks();
    queryBuilder.getRawMany.mockResolvedValue([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
    productsRepo.manager.transaction.mockImplementation(
      async (callback) => callback(manager),
    );
    service = new ProductsService(
      productsRepo as unknown as Repository<Product>,
      {} as Repository<Category>,
      {} as UtilityService,
    );
  });

  it('reorders only the submitted page while retaining the global sequence', async () => {
    await service.reorder([2, 1], 1, 2);

    expect(manager.query).toHaveBeenCalledWith(
      expect.stringContaining('unnest($1::integer[])'),
      [[2, 1, 3]],
    );
  });

  it('rejects IDs that do not exactly match the current page', async () => {
    await expect(service.reorder([1, 3], 1, 2)).rejects.toThrow(
      BadRequestException,
    );

    expect(productsRepo.manager.transaction).not.toHaveBeenCalled();
  });
});
