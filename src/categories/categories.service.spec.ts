import { Repository } from 'typeorm';
import { UtilityService } from 'src/commonServices/utility.service';
import { Category } from '../entities/productCategory/category.entity';
import { CategorySeo } from '../entities/productCategory/category-seo.entity';
import { Offer } from '../entities/product/offer.entity';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto';
import { CategoriesService } from './categories.service';

describe('CategoriesService category slugs', () => {
  const entityManager = { update: jest.fn() };
  const reorderQuery = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue([]),
  };
  const categoryRepo = {
    create: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(() => reorderQuery),
    manager: { transaction: jest.fn() },
    save: jest.fn(),
  };
  const categorySeoRepo = { create: jest.fn() };
  const offerRepo = { findByIds: jest.fn() };
  const utilityService = {
    createSlug: jest.fn((name: string) =>
      name.toLowerCase().replace(/\s+/g, '-'),
    ),
  };

  let service: CategoriesService;

  beforeEach(() => {
    jest.clearAllMocks();
    categoryRepo.manager.transaction.mockImplementation(
      async (callback) => callback(entityManager),
    );
    service = new CategoriesService(
      categoryRepo as unknown as Repository<Category>,
      categorySeoRepo as unknown as Repository<CategorySeo>,
      offerRepo as unknown as Repository<Offer>,
      utilityService as unknown as UtilityService,
    );
  });

  it('creates a unique slug on the backend when the base slug is taken', async () => {
    const savedCategory = {
      id: 8,
      categoryName: 'New Category',
      categorySlug: 'new-category-2',
    } as Category;
    categoryRepo.create.mockImplementation((values) => values);
    categoryRepo.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 3 } as Category)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(savedCategory);
    categoryRepo.save.mockResolvedValue(savedCategory);

    await service.create({
      categoryName: 'New Category',
    } as CreateCategoryDto);

    expect(categoryRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        categorySlug: 'new-category-2',
        position: 1,
      }),
    );
  });

  it('saves a complete category order transactionally', async () => {
    categoryRepo.find.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    await service.reorder([2, 1]);

    expect(categoryRepo.manager.transaction).toHaveBeenCalledTimes(1);
    expect(reorderQuery.orderBy).toHaveBeenCalledWith(
      'category.position',
      'ASC',
    );
    expect(entityManager.update.mock.calls).toEqual([
      [Category, 2, { position: 1 }],
      [Category, 1, { position: 2 }],
    ]);
  });

  it('rejects category orders that omit existing categories', async () => {
    categoryRepo.find.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    await expect(service.reorder([1])).rejects.toThrow(
      'The order must include every category exactly once',
    );

    expect(categoryRepo.manager.transaction).not.toHaveBeenCalled();
  });

  it('regenerates the slug when a category name changes', async () => {
    const category = {
      id: 4,
      categoryName: 'Old Name',
      categorySlug: 'old-name',
    } as Category;
    categoryRepo.findOne
      .mockResolvedValueOnce(category)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(category);
    categoryRepo.save.mockResolvedValue(category);

    await service.update(4, {
      categoryName: 'Updated Name',
    } as UpdateCategoryDto);

    expect(category.categorySlug).toBe('updated-name');
  });
});
