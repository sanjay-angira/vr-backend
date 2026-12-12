import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Category } from '../entities/productCategory/category.entity';
import { Product } from 'src/entities/product/product.entity';
import { CreateProductDto } from 'src/dto/product.dto';
import {
  successResponse,
  errorResponse,
} from 'src/commonServices/response.service';
import { Tags } from 'src/entities/product/tags.entity';
import { Offer } from 'src/entities/product/offer.entity';
import { ProductAttribute } from 'src/entities/product/product-attribute.entity';
import { Attribute } from 'src/entities/product/attribute.entity';
import { AddProductSeoService } from './addProductSeo.service';
import { AddProductVariantService } from './addProductVariant.service';
import { UtilityService } from 'src/commonServices/utility.service';
import {
  Warehouse,
  WarehouseRegistrationStatus,
} from 'src/entities/product/warehouse.entity';

function isProductSlugConflict(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;

  const driverError = (error as { driverError?: Record<string, unknown> })
    .driverError;
  return (
    driverError?.code === '23505' &&
    (String(driverError.detail ?? '').includes('productSlug') ||
      String(driverError.constraint ?? '').includes('productSlug'))
  );
}

@Injectable()
export class AddProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @InjectRepository(Offer)
    private readonly offerRepo: Repository<Offer>,
    @InjectRepository(Tags)
    private readonly tagRepo: Repository<Tags>,
    @InjectRepository(Warehouse)
    private readonly warehouseRepo: Repository<Warehouse>,
    @InjectRepository(ProductAttribute)
    private readonly productAttributeRepo: Repository<ProductAttribute>,
    @InjectRepository(Attribute)
    private readonly attributeRepo: Repository<Attribute>,
    private readonly addProductVariantService: AddProductVariantService,
    private readonly addProductSeoService: AddProductSeoService,
    private readonly utilityService: UtilityService,
  ) {}

  async create(createProductDto: CreateProductDto) {
    try {
      if (!createProductDto.variants?.length) {
        throw new BadRequestException('At least one variant is required');
      }

      /* ================= CATEGORY ================= */
      let category: Category | null = null;
      if (createProductDto.category) {
        category = await this.categoryRepo.findOne({
          where: { id: createProductDto.category },
        });

        if (!category) throw new NotFoundException('Category not found');
      }

      let warehouse: Warehouse | null = null;
      if (createProductDto.warehouseId) {
        warehouse = await this.warehouseRepo.findOne({
          where: {
            id: createProductDto.warehouseId,
            isActive: true,
            registrationStatus: WarehouseRegistrationStatus.REGISTERED,
          },
        });
        if (!warehouse) {
          throw new BadRequestException(
            'Select an active, registered pickup warehouse',
          );
        }
      }

      /* ================= OFFERS ================= */
      let offers: Offer[] = [];
      if (createProductDto.productOffers?.length) {
        const uniqueIds = [...new Set(createProductDto.productOffers)];

        offers = await this.offerRepo.find({
          where: { id: In(uniqueIds) },
        });

        if (offers.length !== uniqueIds.length) {
          throw new NotFoundException('One or more offers not found');
        }
      }

      /* ================= TAGS ================= */
      let tags: Tags[] = [];
      if (createProductDto.productTags?.length) {
        const uniqueIds = [...new Set(createProductDto.productTags)];

        tags = await this.tagRepo.find({
          where: { id: In(uniqueIds) },
        });

        if (tags.length !== uniqueIds.length) {
          throw new NotFoundException('One or more tags not found');
        }
      }

      /* ================= FREQUENT PRODUCTS ================= */
      let frequentlyBoughtProducts: Product[] = [];
      if (createProductDto.frequentlyBoughtTogether?.length) {
        const uniqueIds = [
          ...new Set(createProductDto.frequentlyBoughtTogether),
        ];

        frequentlyBoughtProducts = await this.productRepo.find({
          where: { id: In(uniqueIds) },
        });

        if (frequentlyBoughtProducts.length !== uniqueIds.length) {
          throw new NotFoundException('Invalid frequently bought products');
        }

        const inactive = frequentlyBoughtProducts.find((p) => !p.isActive);
        if (inactive) {
          throw new BadRequestException(
            `Product ID ${inactive.id} is inactive`,
          );
        }
      }

      /* ================= CREATE PRODUCT ================= */
      const lastPosition = await this.productRepo
        .createQueryBuilder('product')
        .select('MAX(product.position)', 'max')
        .getRawOne<{ max: string | null }>();

      const product = this.productRepo.create({
        productName: createProductDto.productName,
        position: Number(lastPosition?.max ?? 0) + 1000,
        productSlug:
          this.utilityService.createSlug(createProductDto.productName) ||
          'product',
        shortDescription: createProductDto.shortDescription ?? null,
        description: createProductDto.description ?? null,
        certificate: createProductDto.certificate?.trim() || null,
        productVideo: createProductDto.productVideo?.trim() || null,
        isActive: createProductDto.isActive ?? true,
        isFeatured: createProductDto.isFeatured ?? false,
        newArrival: createProductDto.newArrival ?? false,
        bestSeller: createProductDto.bestSeller ?? false,
        category: category ?? undefined,
        warehouse: warehouse ?? undefined,
        productOffer: offers[0] ?? null,
        frequentlyBoughtTogether: frequentlyBoughtProducts,
      });

      const baseSlug = product.productSlug;
      let suffix = 1;
      let savedProduct: Product;

      while (true) {
        const candidateSlug = suffix === 1 ? baseSlug : `${baseSlug}-${suffix}`;
        const slugExists = await this.productRepo.exist({
          where: { productSlug: candidateSlug },
        });

        if (slugExists) {
          suffix += 1;
          continue;
        }

        product.productSlug = candidateSlug;
        try {
          savedProduct = await this.productRepo.save(product);
          break;
        } catch (error) {
          if (!isProductSlugConflict(error)) throw error;
          suffix += 1;
        }
      }

      /* ================= VARIANTS ================= */
      await this.addProductVariantService.createVariants(
        savedProduct,
        createProductDto.variants,
      );

      /* ================= TAG BIND ================= */
      if (tags.length) {
        for (const tag of tags) {
          tag.product = savedProduct;
        }
        await this.tagRepo.save(tags);
      }

      /* ================= PRODUCT ATTRIBUTES ================= */
      if (createProductDto.attributes?.length) {
        const attributeIds = createProductDto.attributes.map(
          (attr) => attr.attributeId,
        );
        const uniqueIds = [...new Set(attributeIds)];

        if (uniqueIds.length !== attributeIds.length) {
          throw new BadRequestException(
            'Duplicate attribute IDs are not allowed',
          );
        }

        const attributes = await this.attributeRepo.find({
          where: { id: In(uniqueIds) },
        });

        if (attributes.length !== uniqueIds.length) {
          throw new NotFoundException('One or more attributes not found');
        }

        const productAttributes = uniqueIds.map((attributeId) =>
          this.productAttributeRepo.create({
            product: { id: savedProduct.id },
            attribute: { id: attributeId },
          }),
        );

        await this.productAttributeRepo.save(productAttributes);
      }

      /* ================= SEO ================= */
      if (createProductDto.seo) {
        await this.addProductSeoService.addSeo(
          savedProduct,
          createProductDto.seo,
        );
      }

      const createdProduct = await this.productRepo.findOne({
        where: { id: savedProduct.id },
        relations: [
          'variants',
          'variants.images',
          'variants.variantAttributes',
          'variants.variantAttributes.attribute',
          'variants.productVariantOffer',
          'productAttributes',
          'productAttributes.attribute',
          'images',
          'seo',
          'productTags',
          'productOffer',
          'category',
        ],
      });

      return successResponse(
        createdProduct ?? savedProduct,
        'Product created successfully',
        201,
      );
    } catch (error) {
      throw error;
    }
  }
}
