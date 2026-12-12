import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayMaxSize,
  IsArray,
  ArrayUnique,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsObject,
  Min,
  IsString,
  ValidateIf,
  ValidateNested,
  IsInt,
  Matches,
  Max,
} from 'class-validator';
import { AtttributeViewOption } from 'src/entities/product/product-variant-attribute.entity';
import { PaginationDto } from './common.dto';

export class ProductQueryDto extends PaginationDto {
  @IsOptional()
  @IsString()
  categoryId?: string;
}

export class ReorderProductsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  productIds!: number[];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageNumber!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize!: number;
}

export class ProductAttributeDto {
  @Type(() => Number)
  @IsNumber()
  attributeId!: number;
}

export class VariantAttributeDto {
  @Type(() => Number)
  @IsNumber()
  attributeId!: number;

  @IsOptional()
  @IsString()
  value?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsEnum(AtttributeViewOption)
  viewOption?: AtttributeViewOption;
}

/** Product/variant image input — original URL. Size columns filled server-side. */
export class ImageInputDto {
  @ValidateIf((o: ImageInputDto) => !o.url?.trim())
  @IsString()
  @IsNotEmpty()
  originalUrl?: string;

  /** @deprecated Prefer originalUrl — still accepted for older clients. */
  @ValidateIf((o: ImageInputDto) => !o.originalUrl?.trim())
  @IsString()
  @IsNotEmpty()
  url?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsString()
  webp400?: string | null;

  @IsOptional()
  @IsString()
  webp800?: string | null;

  @IsOptional()
  @IsString()
  webp1200?: string | null;
}

export class CreateVariantDto {
  @IsOptional()
  @IsNumber()
  id?: number;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsNumber()
  price!: number;

  @IsNumber()
  stock!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  packageHeightCm!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  packageWidthCm!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  packageLengthCm!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  packageWeightGrams!: number;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  sku!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  productVariantTags?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImageInputDto)
  images?: ImageInputDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1, { message: 'A product variant can have only one offer' })
  @IsNumber({}, { each: true })
  productVariantOffers?: number[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VariantAttributeDto)
  variantAttributes?: VariantAttributeDto[];
}

export class CreateProductSeoDto {
  @IsOptional()
  @IsString()
  metaTitle?: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsOptional()
  @IsString()
  metaKeywords?: string;

  @IsOptional()
  @IsString()
  focusKeyword?: string;

  @IsOptional()
  @IsString()
  canonicalUrl?: string;

  @IsOptional()
  @IsString()
  metaRobots?: string;

  @IsOptional()
  @IsString()
  ogTitle?: string;

  @IsOptional()
  @IsString()
  ogDescription?: string;

  @IsOptional()
  @IsString()
  ogImage?: string;

  @IsOptional()
  @IsString()
  ogType?: string;

  @IsOptional()
  @IsString()
  twitterCard?: string;

  @IsOptional()
  @IsString()
  twitterTitle?: string;

  @IsOptional()
  @IsString()
  twitterDescription?: string;

  @IsOptional()
  @IsString()
  twitterImage?: string;

  @IsOptional()
  @IsString()
  schemaType?: string;

  @IsOptional()
  @IsObject()
  schemaData?: Record<string, unknown> | null;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  breadcrumbsTitle?: string;

  @IsOptional()
  @IsString()
  primaryKeywordDensity?: string;
}

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  productName!: string;

  @IsOptional()
  @IsString()
  productSlug?: string;

  @IsString()
  @IsOptional()
  shortDescription?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsOptional()
  @IsString()
  certificate?: string | null;

  @IsOptional()
  @IsString()
  productVideo?: string | null;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;

  @IsBoolean()
  @IsOptional()
  newArrival?: boolean;

  @IsBoolean()
  @IsOptional()
  bestSeller?: boolean;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  warehouseId?: number | null;

  @IsNumber()
  @IsOptional()
  category?: number;

  @IsArray()
  @IsOptional()
  @ArrayMaxSize(1, { message: 'A product can have only one offer' })
  @IsNumber({}, { each: true })
  productOffers?: number[];

  @IsArray()
  @IsOptional()
  @IsNumber({}, { each: true })
  productTags?: number[];

  @IsArray()
  @ArrayMinSize(1, { message: 'At least one variant is required' })
  @ValidateNested({ each: true })
  @Type(() => CreateVariantDto)
  variants!: CreateVariantDto[];

  @ValidateNested()
  @Type(() => CreateProductSeoDto)
  @IsOptional()
  seo?: CreateProductSeoDto;

  @IsArray()
  @IsOptional()
  @IsNumber({}, { each: true })
  frequentlyBoughtTogether?: number[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductAttributeDto)
  attributes?: ProductAttributeDto[];
}

export class UpdateVariantDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  id?: number;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  price?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  stock?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  packageHeightCm!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  packageWidthCm!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  packageLengthCm!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  packageWeightGrams!: number;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  sku!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  productVariantTags?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImageInputDto)
  images?: ImageInputDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1, { message: 'A product variant can have only one offer' })
  @Type(() => Number)
  @IsNumber({}, { each: true })
  productVariantOffers?: number[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VariantAttributeDto)
  variantAttributes?: VariantAttributeDto[];
}

export class UpdateProductSeoDto {
  @IsOptional()
  @IsString()
  metaTitle?: string;

  @IsOptional()
  @IsString()
  metaDescription?: string;

  @IsOptional()
  @IsString()
  metaKeywords?: string;

  @IsOptional()
  @IsString()
  focusKeyword?: string;

  @IsOptional()
  @IsString()
  canonicalUrl?: string;

  @IsOptional()
  @IsString()
  metaRobots?: string;

  @IsOptional()
  @IsString()
  ogTitle?: string;

  @IsOptional()
  @IsString()
  ogDescription?: string;

  @IsOptional()
  @IsString()
  ogImage?: string;

  @IsOptional()
  @IsString()
  ogType?: string;

  @IsOptional()
  @IsString()
  twitterCard?: string;

  @IsOptional()
  @IsString()
  twitterTitle?: string;

  @IsOptional()
  @IsString()
  twitterDescription?: string;

  @IsOptional()
  @IsString()
  twitterImage?: string;

  @IsOptional()
  @IsString()
  schemaType?: string;

  @IsOptional()
  @IsObject()
  schemaData?: Record<string, unknown> | null;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  breadcrumbsTitle?: string;

  @IsOptional()
  @IsString()
  primaryKeywordDensity?: string;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  productName?: string;

  @IsOptional()
  @IsString()
  productSlug?: string;

  @IsOptional()
  @IsString()
  shortDescription?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  certificate?: string | null;

  @IsOptional()
  @IsString()
  productVideo?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsBoolean()
  newArrival?: boolean;

  @IsOptional()
  @IsBoolean()
  bestSeller?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  warehouseId?: number | null;


  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  category?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1, { message: 'A product can have only one offer' })
  @Type(() => Number)
  @IsNumber({}, { each: true })
  productOffers?: number[];

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  productTags?: number[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateVariantDto)
  variants?: UpdateVariantDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateProductSeoDto)
  seo?: UpdateProductSeoDto;

  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsNumber({}, { each: true })
  frequentlyBoughtTogether?: number[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductAttributeDto)
  attributes?: ProductAttributeDto[];
}
