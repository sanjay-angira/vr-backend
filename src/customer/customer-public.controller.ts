import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CustomerApi } from 'src/commonServices/admin-api.decorator';
import { RedisService } from 'src/redis/redis.service';
import { CmsPageQueryDto } from 'src/dto/cms-page.dto';
import { PaginationDto } from 'src/dto/common.dto';
import {
  SendContactLeadOtpDto,
  VerifyContactLeadOtpDto,
} from 'src/dto/contact-us-lead.dto';
import { SubscribeNewsletterDto } from 'src/dto/newsletter.dto';
import { AnnouncementsService } from 'src/announcements/announcements.service';
import { CmsPageService } from 'src/cms-page/cms-page.service';
import { ContactUsLeadsService } from 'src/contact-us-leads/contact-us-leads.service';
import { CouponsService } from 'src/coupons/coupons.service';
import { NewsletterService } from 'src/newsletter/newsletter.service';
import { successResponse } from 'src/commonServices/response.service';
import {
  ShippingService,
  type PaymentMode,
} from 'src/shipping/shipping.service';

@ApiTags('Customer App')
@Controller('customer')
export class CustomerPublicController {
  constructor(
    private readonly cmsPageService: CmsPageService,
    private readonly couponsService: CouponsService,
    private readonly announcementsService: AnnouncementsService,
    private readonly newsletterService: NewsletterService,
    private readonly contactUsLeadsService: ContactUsLeadsService,
    private readonly shippingService: ShippingService,
    private readonly redisCacheService: RedisService,
  ) {}

  @Get('coupons/public')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Get active public coupons for the storefront' })
  findPublicCoupons(@Query() paginationDto: PaginationDto) {
    return this.redisCacheService.getOrLoad(
      'public-coupons',
      paginationDto,
      () => this.couponsService.findPublic(paginationDto),
    );
  }

  @Get('cms-pages/public')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Get active CMS page summaries for the storefront' })
  findPublicCmsPages(@Query() query: CmsPageQueryDto) {
    return this.redisCacheService.getOrLoad('cms-pages', query, () =>
      this.cmsPageService.findPublic(query),
    );
  }

  @Get('cms-pages/slug/:slug')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Get an active CMS page by slug' })
  @ApiParam({ name: 'slug', type: String })
  findPublicCmsPageBySlug(@Param('slug') slug: string) {
    return this.redisCacheService.getOrLoad('cms-page-by-slug', { slug }, () =>
      this.cmsPageService.findBySlug(slug, true),
    );
  }

  @Get('announcements/active')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Get active announcements for the storefront' })
  findActiveAnnouncements() {
    return this.redisCacheService.getOrLoad('announcements', {}, () =>
      this.announcementsService.findActive(),
    );
  }

  @Post('newsletter/subscribe')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Subscribe to the newsletter' })
  @ApiBody({ type: SubscribeNewsletterDto })
  subscribeToNewsletter(@Body() dto: SubscribeNewsletterDto) {
    return this.newsletterService.subscribe(dto);
  }

  @Post('contact-us/send-otp')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Send OTP for contact-us lead email verification' })
  @ApiBody({ type: SendContactLeadOtpDto })
  sendContactLeadOtp(@Body() dto: SendContactLeadOtpDto) {
    return this.contactUsLeadsService.sendOtp(dto);
  }

  @Post('contact-us/verify-otp')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Verify OTP and create a contact-us lead' })
  @ApiBody({ type: VerifyContactLeadOtpDto })
  verifyContactLeadOtp(@Body() dto: VerifyContactLeadOtpDto) {
    return this.contactUsLeadsService.verifyOtp(dto);
  }

  @Get('shipping/serviceability')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Check delivery serviceability for the storefront' })
  @ApiQuery({ name: 'pincode', required: false, type: String })
  @ApiQuery({ name: 'subtotal', required: false, type: Number })
  @ApiQuery({ name: 'weightGrams', required: false, type: Number })
  @ApiQuery({ name: 'packageHeightCm', required: false, type: Number })
  @ApiQuery({ name: 'packageWidthCm', required: false, type: Number })
  @ApiQuery({ name: 'packageLengthCm', required: false, type: Number })
  @ApiQuery({ name: 'variantId', required: false, type: Number })
  @ApiQuery({ name: 'paymentMode', required: false, enum: ['COD', 'Pre-paid'] })
  async checkServiceability(
    @Query('pincode') pincode?: string,
    @Query('subtotal') subtotal?: string,
    @Query('weightGrams') weightGrams?: string,
    @Query('packageHeightCm') packageHeightCm?: string,
    @Query('packageWidthCm') packageWidthCm?: string,
    @Query('packageLengthCm') packageLengthCm?: string,
    @Query('variantId') variantId?: string,
    @Query('paymentMode') paymentMode?: string,
  ) {
    const safePaymentMode =
      paymentMode === 'COD' || paymentMode === 'Pre-paid'
        ? paymentMode
        : 'Pre-paid';

    const params = {
      pincode,
      subtotal,
      weightGrams,
      packageHeightCm,
      packageWidthCm,
      packageLengthCm,
      variantId,
      paymentMode: safePaymentMode,
    };

    return this.redisCacheService.getOrLoad(
      'shipping-serviceability',
      params,
      async () => {
        const payload = await this.shippingService.checkPincode(pincode ?? '', {
          subtotal: Number(subtotal) || 0,
          weightGrams: Number(weightGrams) || 0,
          packageHeightCm:
            packageHeightCm === undefined ? undefined : Number(packageHeightCm),
          packageWidthCm:
            packageWidthCm === undefined ? undefined : Number(packageWidthCm),
          packageLengthCm:
            packageLengthCm === undefined ? undefined : Number(packageLengthCm),
          productVariantId:
            variantId === undefined ? undefined : Number(variantId),
          paymentMode: safePaymentMode,
        });

        return successResponse(
          payload,
          payload.message || 'Delivery status checked',
        );
      },
    );
  }

  @Get('shipping/location')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Look up a delivery PIN code from coordinates' })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lng', required: false, type: Number })
  async reverseGeocode(
    @Query('lat') latitude?: string,
    @Query('lng') longitude?: string,
  ) {
    return this.redisCacheService.getOrLoad(
      'shipping-location',
      { latitude, longitude },
      async () => {
        const payload = await this.shippingService.reverseGeocode(
          latitude ?? '',
          longitude ?? '',
        );

        return successResponse(
          payload,
          payload.message || 'Location lookup completed',
        );
      },
    );
  }

  @Get('shipping/estimate')
  @CustomerApi({ allowGuest: true })
  @ApiOperation({ summary: 'Estimate shipping for a product and PIN code' })
  @ApiQuery({ name: 'deliveryPincode', required: false, type: String })
  @ApiQuery({ name: 'weightGrams', required: false, type: Number })
  @ApiQuery({ name: 'packageHeightCm', required: false, type: Number })
  @ApiQuery({ name: 'packageWidthCm', required: false, type: Number })
  @ApiQuery({ name: 'packageLengthCm', required: false, type: Number })
  @ApiQuery({ name: 'variantId', required: false, type: Number })
  @ApiQuery({ name: 'paymentMode', required: true, enum: ['COD', 'Pre-paid'] })
  async estimateProductShipping(
    @Query('deliveryPincode') deliveryPincode?: string,
    @Query('weightGrams') weightGrams?: string,
    @Query('packageHeightCm') packageHeightCm?: string,
    @Query('packageWidthCm') packageWidthCm?: string,
    @Query('packageLengthCm') packageLengthCm?: string,
    @Query('variantId') variantId?: string,
    @Query('paymentMode') paymentMode?: string,
  ) {
    if (paymentMode !== 'Pre-paid' && paymentMode !== 'COD') {
      throw new BadRequestException('paymentMode must be Pre-paid or COD');
    }

    const validatedPaymentMode: PaymentMode = paymentMode;
    const params = {
      deliveryPincode,
      weightGrams,
      packageHeightCm,
      packageWidthCm,
      packageLengthCm,
      variantId,
      paymentMode: validatedPaymentMode,
    };

    return this.redisCacheService.getOrLoad(
      'shipping-estimate',
      params,
      async () => {
        const payload = await this.shippingService.calculateShipping({
          deliveryPincode: deliveryPincode ?? '',
          weightGrams: Number(weightGrams),
          packageHeightCm: Number(packageHeightCm),
          packageWidthCm: Number(packageWidthCm),
          packageLengthCm: Number(packageLengthCm),
          productVariantId:
            variantId === undefined ? undefined : Number(variantId),
          paymentMode: validatedPaymentMode,
        });

        return successResponse(payload, 'Shipping estimate fetched');
      },
    );
  }
}
