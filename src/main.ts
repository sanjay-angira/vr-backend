import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { renameProductImageUrlColumns } from './commonServices/rename-product-image-url';
import { migrateCmsImagesOntoParents } from './commonServices/migrate-cms-images-onto-parents';
import { migrateCategoryResponsiveFields } from './commonServices/migrate-category-responsive-fields';
import { migrateCategoryPosition } from './commonServices/migrate-category-position';
import { migrateProductPosition } from './commonServices/migrate-product-position';
import { removeCmsSections } from './commonServices/remove-cms-sections';
import { removeHeaderCms } from './commonServices/remove-header-cms';
import { migrateProductImagesToVariants } from './commonServices/migrate-product-images-to-variants';
import { migrateCategorySeoFields } from './commonServices/migrate-category-seo-fields';
import { migrateProductVariantPackageDimensions } from './commonServices/migrate-product-variant-package-dimensions';
import { migrateRequiredVariantSkus } from './commonServices/migrate-required-variant-skus';
import { migrateWarehouses } from './commonServices/migrate-warehouses';
import { migrateProductStatusColumns } from './commonServices/migrate-product-status-columns';
import { migrateBrandRemoval } from './commonServices/migrate-brand-removal';
import { migrateOfferResponsiveImages } from './commonServices/migrate-offer-responsive-images';
import { migrateCouponTimeBased } from './commonServices/migrate-coupon-time-based';
import { migrateNewsletterSubscribers } from './commonServices/migrate-newsletter-subscribers';
import { migrateBannerResponsiveFields } from './commonServices/migrate-banner-responsive-fields';
import { migrateProductVariantTags } from './commonServices/migrate-product-variant-tags';
import { migrateProductMedia } from './commonServices/migrate-product-media';
import { migrateOfferTargetRelations } from './commonServices/migrate-offer-target-relations';
import { migrateAnnouncements } from './commonServices/migrate-announcements';
import { migrateCmsPageType } from './commonServices/migrate-cms-page-type';

async function prepareImageUrlColumns() {
  const prep = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    synchronize: false,
    entities: [],
  });

  await prep.initialize();
  try {
    await renameProductImageUrlColumns(prep);
    await migrateProductImagesToVariants(prep);
    await migrateCmsImagesOntoParents(prep);
    await migrateBannerResponsiveFields(prep);
    await migrateCategoryResponsiveFields(prep);
    await migrateCategoryPosition(prep);
    await migrateProductPosition(prep);
    await removeCmsSections(prep);
    await removeHeaderCms(prep);
    await migrateAnnouncements(prep);
    await migrateCmsPageType(prep);
    await migrateCategorySeoFields(prep);
    await migrateProductVariantPackageDimensions(prep);
    await migrateProductVariantTags(prep);
    await migrateProductMedia(prep);
    await migrateRequiredVariantSkus(prep);
    await migrateProductStatusColumns(prep);
    await migrateBrandRemoval(prep);
    await migrateWarehouses(prep);
    await migrateOfferResponsiveImages(prep);
    await migrateOfferTargetRelations(prep);
    await migrateCouponTimeBased(prep);
    await migrateNewsletterSubscribers(prep);
  } finally {
    await prep.destroy();
  }
}

async function bootstrap() {
  // Must run before TypeORM synchronize — otherwise Nest may DROP+ADD
  // originalUrl as NOT NULL and fail on existing variant/product image rows.
  await prepareImageUrlColumns();

  const app = await NestFactory.create(AppModule, { rawBody: true });

  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://localhost:3001',
      'https://vrindavanrasa.com',
      'https://www.vrindavanrasa.com',
      'https://superadmin.vrindavanrasa.com',
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      // whitelist: true,
      // forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.setGlobalPrefix('backend/api');

  const config = new DocumentBuilder()
    .setTitle('Spiritual Store API')
    .setDescription(
      'API documentation for the spiritual products e-commerce backend',
    )
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token',
    )
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('backend/api/docs', app, document);

  const port = process.env.PORT ? Number(process.env.PORT) : 8080;
  await app.listen(port);
  console.log(
    `Application is running on: http://localhost:${port}/backend/api`,
  );
  console.log(
    `Swagger docs available at: http://localhost:${port}/backend/api/docs`,
  );
}
bootstrap();
