import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { successResponse } from 'src/commonServices/response.service';
import { Product } from 'src/entities/product/product.entity';
import { Category } from 'src/entities/productCategory/category.entity';
import { ILike, Repository } from 'typeorm';
import { pickOptimizedImageUrl } from 'src/commonServices/image-url.util';
import { categoryImageSource, categoryMobileImageSource } from 'src/commonServices/image-relation.util';



@Injectable()
export class CustomerCategoryService {
    constructor(
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(Category)
        private readonly categoryRepository: Repository<Category>,

    ) { }


    async getStoreCategories(query: {
        pageNumber?: string | number;
        pageSize?: string | number;
    } = {}) {
        const requestedPageNumber = Number(query.pageNumber);
        const requestedPageSize = Number(query.pageSize);
        const pageNumber =
            Number.isSafeInteger(requestedPageNumber) && requestedPageNumber > 0
                ? requestedPageNumber
                : 1;
        const pageSize =
            Number.isSafeInteger(requestedPageSize) && requestedPageSize > 0
                ? Math.min(requestedPageSize, 50)
                : 12;

        const [categories, count] = await this.categoryRepository
            .createQueryBuilder('category')
            .leftJoinAndSelect('category.parent', 'parent')
            .where('category.isActive = :isActive', { isActive: true })
            .orderBy('category.categoryName', 'ASC')
            .addOrderBy('category.id', 'ASC')
            .skip((pageNumber - 1) * pageSize)
            .take(pageSize)
            .getManyAndCount();

        const rows = await Promise.all(
            categories.map(async (category) => {
                const productCount = await this.productRepository.count({
                    where: {
                        isActive: true,
                        category: { id: category.id },
                    },
                });

                return {
                    id: category.id,
                    name: category.categoryName,
                    slug: category.categorySlug,
                    description: category.description || '',
                    shortDescription: category.shortDescription || '',
                    image: pickOptimizedImageUrl(categoryImageSource(category), 400),
                    categoryIcon: category.categoryIcon || null,
                    mobileImage: pickOptimizedImageUrl(
                        categoryMobileImageSource(category),
                        400,
                    ),
                    bannerImage: category.bannerImage || null,
                    productCount,
                    parentId: category.parent?.id ?? null,
                };
            }),
        );

        return successResponse(
            { rows, count, pageNumber, pageSize },
            'Categories retrieved successfully',
        );
    }

    async getStoreCategoryBySlug(slug: string) {
        const category = await this.categoryRepository.findOne({
            where: {
                categorySlug: ILike(slug.trim()),
                isActive: true,
            },
            relations: { parent: true },
        });

        if (!category) {
            throw new NotFoundException('Category not found');
        }

        return successResponse(
            category,
            'Category retrieved successfully',
        );
    }
}
