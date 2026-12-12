import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { ReviewsModule } from './reviews/reviews.module';
import { SettingsModule } from './settings/settings.module';
import { ModulesModule } from './modules/modules.module';
import { RolesModule } from './roles/roles.module';
import { BlogModule } from './blog/blog.module';
import { OffersModule } from './offers/offers.module';
import { FaqModule } from './faq/faq.module';
import { CouponsModule } from './coupons/coupons.module';
import { ProductTagsModule } from './tags/product-tags.module';
import { AttributeModule } from './attribute/attribute.module';
import { CustomerModule } from './customer/customer.module';
import { ContactUsLeadsModule } from './contact-us-leads/contact-us-leads.module';
import { NewsletterModule } from './newsletter/newsletter.module';
import { ScheduleModule } from '@nestjs/schedule';
import { BannerModule } from './banner/banner.module';
import { UploadModule } from './upload/upload.module';
import { CmsPageModule } from './cms-page/cms-page.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ShippingModule } from './shipping/shipping.module';
import { WarehousesModule } from './warehouses/warehouses.module';
import { AnnouncementsModule } from './announcements/announcements.module';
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
import { CommonModule } from './commonServices/common.module';
import { AdminAuthGuard } from './commonServices/admin-auth.guard';

// Main application module
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CommonModule,
    TypeOrmModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        type: 'postgres' as const,
        schema: 'public',
        host: configService.get<string>('DB_HOST'),
        port: parseInt(configService.get<string>('DB_PORT') || '5432', 10),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        entities: [__dirname + '/**/*.entity{.ts,.js,.tsx,.jsx}'],
        synchronize: false,
        autoLoadEntities: true,
        logging: true,

        extra: {
          max: 5,
          min: 1,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000,
        },
      }),
      dataSourceFactory: async (options) => {
        if (!options) {
          throw new Error('TypeORM options are required');
        }

        // Safety net if main.ts prep was skipped (e.g. tests).
        const prep = new DataSource({
          ...options,
          synchronize: true,
          entities: [],
          migrations: [],
          subscribers: [],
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

        const dataSource = new DataSource(options);
        await dataSource.initialize();
        return dataSource;
      },
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    AttributeModule,
    CategoriesModule,
    ProductsModule,
    UsersModule,
    AuthModule,
    OrdersModule,
    PaymentsModule,
    ReviewsModule,
    SettingsModule,
    ModulesModule,
    RolesModule,
    BlogModule,
    OffersModule,
    FaqModule,
    CouponsModule,
    ProductTagsModule,
    CustomerModule,
    ContactUsLeadsModule,
    NewsletterModule,
    BannerModule,
    UploadModule,
    CmsPageModule,
    DashboardModule,
    ShippingModule,
    WarehousesModule,
    AnnouncementsModule,
  ],
  controllers: [],
  providers: [{ provide: APP_GUARD, useClass: AdminAuthGuard }],
})
export class AppModule {}
