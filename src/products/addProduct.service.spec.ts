import { Repository } from 'typeorm';
import { UtilityService } from 'src/commonServices/utility.service';
import { Attribute } from '../entities/product/attribute.entity';
import { Offer } from '../entities/product/offer.entity';
import { Product } from '../entities/product/product.entity';
import { ProductAttribute } from '../entities/product/product-attribute.entity';
import { Tags } from '../entities/product/tags.entity';
import { Warehouse } from '../entities/product/warehouse.entity';
import { Category } from '../entities/productCategory/category.entity';
import { CreateProductDto } from '../dto/product.dto';
import { AddProductSeoService } from './addProductSeo.service';
import { AddProductVariantService } from './addProductVariant.service';
import { AddProductService } from './addProduct.service';

describe('AddProductService order', () => {
  it('appends new products after the current manual order', async () => {
    const savedProduct = { id: 8, productName: 'New product' } as Product;
    const positionQuery = {
      select: jest.fn().mockReturnThis(),
      getRawOne: jest.fn().mockResolvedValue({ max: '5000' }),
    };
    const productRepo = {
      createQueryBuilder: jest.fn(() => positionQuery),
      create: jest.fn((values: Partial<Product>) => values),
      exist: jest.fn().mockResolvedValue(false),
      save: jest.fn().mockResolvedValue(savedProduct),
      findOne: jest.fn().mockResolvedValue(savedProduct),
    };
    const variantService = { createVariants: jest.fn() };
    const service = new AddProductService(
      productRepo as unknown as Repository<Product>,
      {} as Repository<Category>,
      {} as Repository<Offer>,
      {} as Repository<Tags>,
      {} as Repository<Warehouse>,
      {} as Repository<ProductAttribute>,
      {} as Repository<Attribute>,
      variantService as unknown as AddProductVariantService,
      {} as AddProductSeoService,
      { createSlug: jest.fn().mockReturnValue('new-product') } as unknown as UtilityService,
    );

    await service.create({
      productName: 'New product',
      variants: [
        {
          name: 'Standard',
          price: 1,
          stock: 1,
          packageHeightCm: 1,
          packageWidthCm: 1,
          packageLengthCm: 1,
          packageWeightGrams: 1,
          sku: 'NEW-001',
        },
      ],
    } as CreateProductDto);

    expect(productRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ position: 6000 }),
    );
  });
});
