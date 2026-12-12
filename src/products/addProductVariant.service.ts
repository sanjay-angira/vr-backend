import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Product } from 'src/entities/product/product.entity';
import { ProductVariant } from 'src/entities/product/product-variants.entity';
import { VariantImage } from 'src/entities/product/variant-image.entity';
import { Attribute } from 'src/entities/product/attribute.entity';
import { Offer } from 'src/entities/product/offer.entity';
import {
  AtttributeViewOption,
  VariantAttribute,
} from 'src/entities/product/product-variant-attribute.entity';
import { CreateVariantDto } from 'src/dto/product.dto';
import { productImageColumnFields } from 'src/commonServices/image-asset.util';
import { UtilityService } from 'src/commonServices/utility.service';

@Injectable()
export class AddProductVariantService {
  constructor(
    @InjectRepository(ProductVariant)
    private readonly variantRepo: Repository<ProductVariant>,
    @InjectRepository(VariantImage)
    private readonly variantImageRepo: Repository<VariantImage>,
    @InjectRepository(VariantAttribute)
    private readonly variantAttributeRepo: Repository<VariantAttribute>,
    @InjectRepository(Attribute)
    private readonly attributeRepo: Repository<Attribute>,
    @InjectRepository(Offer)
    private readonly offerRepo: Repository<Offer>,
    private readonly utilityService: UtilityService,
  ) {}

  async createVariants(product: Product, variants: CreateVariantDto[]) {
    for (const v of variants) {
      const variantName = v.name?.trim();
      if (!variantName) {
        throw new BadRequestException('Variant name is required');
      }

      const sku = v.sku?.trim();
      if (!sku) {
        throw new BadRequestException('Variant SKU is required');
      }

      const offerIds = [...new Set(v.productVariantOffers ?? [])];
      const offers = offerIds.length
        ? await this.offerRepo.find({ where: { id: In(offerIds) } })
        : [];
      if (offers.length !== offerIds.length) {
        throw new NotFoundException('One or more variant offers not found');
      }

      const newVariant = this.variantRepo.create({
        name: variantName,
        price: v.price,
        stock: v.stock,
        packageHeightCm: v.packageHeightCm,
        packageWidthCm: v.packageWidthCm,
        packageLengthCm: v.packageLengthCm,
        packageWeightGrams: v.packageWeightGrams,
        sku,
        slug: await this.generateUniqueVariantSlug(variantName),
        description: v.description ?? null,
        productVariantTags: v.productVariantTags?.trim() || null,
        product: { id: product.id },
        productVariantOffer: offers[0] ?? null,
      });

      const savedVariant = await this.variantRepo.save(newVariant);

      if (v.images?.length) {
        const images = v.images.map((img) =>
          this.variantImageRepo.create({
            ...productImageColumnFields(img),
            sortOrder: img.sortOrder ?? 0,
            variant: { id: savedVariant.id },
          }),
        );

        await this.variantImageRepo.save(images);
      }

      if (v.variantAttributes?.length) {
        await this.saveVariantAttributes(savedVariant.id, v.variantAttributes);
      }
    }
  }

  private async generateUniqueVariantSlug(
    variantName: string,
  ): Promise<string> {
    const baseSlug = this.utilityService.createSlug(variantName) || 'variant';
    let slug = baseSlug;
    let suffix = 2;
    while (await this.variantRepo.exist({ where: { slug } })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    return slug;
  }

  private async saveVariantAttributes(
    variantId: number,
    variantAttributes: CreateVariantDto['variantAttributes'],
  ) {
    if (!variantAttributes?.length) return;

    const attributeIds = variantAttributes.map((va) => va.attributeId);
    const uniqueIds = [...new Set(attributeIds)];
    const attributes = await this.attributeRepo.find({
      where: { id: In(uniqueIds) },
    });

    if (attributes.length !== uniqueIds.length) {
      throw new NotFoundException('One or more variant attributes not found');
    }

    const rows = variantAttributes.map((va) =>
      this.variantAttributeRepo.create({
        variant: { id: variantId },
        attribute: { id: va.attributeId },
        value: va.value ?? '',
        code: va.code ?? null,
        image: va.image ?? null,
        viewOption: va.viewOption ?? AtttributeViewOption.VALUE,
      }),
    );

    await this.variantAttributeRepo.save(rows);
  }
}
