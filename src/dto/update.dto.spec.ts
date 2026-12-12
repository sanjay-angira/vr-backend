import { ValidationPipe } from '@nestjs/common';
import { UpdateCategoryDto } from './category.dto';
import { UpdateProductDto } from './product.dto';
import { UpdateBrandDto } from './brand.dto';
import { UpdateBlogDto } from './blog.dto';
import { UpdateCouponDto } from './coupon.dto';

describe('update DTO numeric values', () => {
  const pipe = new ValidationPipe({
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  });

  it('converts category parent and offer IDs from form strings', async () => {
    const result = await pipe.transform(
      { parentId: '2', offerIds: ['3'] },
      { type: 'body', metatype: UpdateCategoryDto },
    );

    expect(result.parentId).toBe(2);
    expect(result.offerIds).toEqual([3]);
  });

  it('rejects more than one offer on a category, product, or product variant', async () => {
    await expect(
      pipe.transform(
        { offerIds: ['3', '4'] },
        { type: 'body', metatype: UpdateCategoryDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { productOffers: ['3', '4'] },
        { type: 'body', metatype: UpdateProductDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        {
          variants: [
            {
              name: 'Variant',
              sku: 'SKU-1',
              packageHeightCm: 1,
              packageWidthCm: 1,
              packageLengthCm: 1,
              packageWeightGrams: 1,
              productVariantOffers: ['3', '4'],
            },
          ],
        },
        { type: 'body', metatype: UpdateProductDto },
      ),
    ).rejects.toThrow();
  });

  it('converts product and nested variant IDs from form strings', async () => {
    const result = await pipe.transform(
      {
        brandId: '2',
        category: '5',
        productOffers: ['1'],
        productTags: ['3'],
        frequentlyBoughtTogether: ['4'],
        variants: [
          {
            id: '10',
            price: '199',
            stock: '12',
            packageHeightCm: '10',
            packageWidthCm: '15',
            packageLengthCm: '20',
            packageWeightGrams: '500',
            sku: 'SKU-100',
            productVariantOffers: ['12'],
          },
        ],
      },
      { type: 'body', metatype: UpdateProductDto },
    );

    expect(result.brandId).toBe(2);
    expect(result.category).toBe(5);
    expect(result.productOffers).toEqual([1]);
    expect(result.productTags).toEqual([3]);
    expect(result.frequentlyBoughtTogether).toEqual([4]);
    expect(result.variants[0]).toMatchObject({
      id: 10,
      price: 199,
      stock: 12,
      packageHeightCm: 10,
      packageWidthCm: 15,
      packageLengthCm: 20,
      packageWeightGrams: 500,
      sku: 'SKU-100',
      productVariantOffers: [12],
    });
  });

  it('preserves a free-text tag on product variants', async () => {
    const result = await pipe.transform(
      {
        variants: [
          {
            id: '10',
            name: 'Single pack',
            sku: 'SKU-100',
            price: '199',
            stock: '12',
            packageHeightCm: '10',
            packageWidthCm: '15',
            packageLengthCm: '20',
            packageWeightGrams: '500',
            productVariantTags: 'limited-edition',
          },
        ],
      },
      { type: 'body', metatype: UpdateProductDto },
    );

    expect(result.variants[0].productVariantTags).toBe('limited-edition');
  });

  it('preserves product certificate and video URLs', async () => {
    const result = await pipe.transform(
      {
        certificate: 'https://cdn.example.com/certificate.png',
        productVideo: 'https://cdn.example.com/product.mp4',
      },
      { type: 'body', metatype: UpdateProductDto },
    );

    expect(result.certificate).toBe('https://cdn.example.com/certificate.png');
    expect(result.productVideo).toBe('https://cdn.example.com/product.mp4');
  });

  it('requires positive package dimensions and weight for product variants', async () => {
    await expect(
      pipe.transform(
        {
          variants: [
            {
              name: 'Single pack',
              slug: 'single-pack',
              price: '199',
              stock: '12',
            },
          ],
        },
        { type: 'body', metatype: UpdateProductDto },
      ),
    ).rejects.toThrow();
  });

  it('requires a non-empty SKU for product variants', async () => {
    await expect(
      pipe.transform(
        {
          variants: [
            {
              name: 'Single pack',
              slug: 'single-pack',
              price: '199',
              stock: '12',
              packageHeightCm: '10',
              packageWidthCm: '15',
              packageLengthCm: '20',
              packageWeightGrams: '500',
            },
          ],
        },
        { type: 'body', metatype: UpdateProductDto },
      ),
    ).rejects.toThrow();
  });

  it('rejects whitespace-only SKUs for product variants', async () => {
    await expect(
      pipe.transform(
        {
          variants: [
            {
              name: 'Single pack',
              slug: 'single-pack',
              price: '199',
              stock: '12',
              packageHeightCm: '10',
              packageWidthCm: '15',
              packageLengthCm: '20',
              packageWeightGrams: '500',
              sku: '   ',
            },
          ],
        },
        { type: 'body', metatype: UpdateProductDto },
      ),
    ).rejects.toThrow();
  });

  it('converts brand, blog, and coupon selected IDs from form strings', async () => {
    const brand = await pipe.transform(
      { categoryIds: ['2'], offerIds: ['3'] },
      { type: 'body', metatype: UpdateBrandDto },
    );
    const blog = await pipe.transform(
      { tagIds: ['4'] },
      { type: 'body', metatype: UpdateBlogDto },
    );
    const coupon = await pipe.transform(
      { userIds: ['5'] },
      { type: 'body', metatype: UpdateCouponDto },
    );

    expect(brand.categoryIds).toEqual([2]);
    expect(brand.offerIds).toEqual([3]);
    expect(blog.tagIds).toEqual([4]);
    expect(coupon.userIds).toEqual([5]);
  });
});
