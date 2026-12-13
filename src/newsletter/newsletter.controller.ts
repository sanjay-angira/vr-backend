import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PaginationDto } from 'src/dto/common.dto';
import { AdminApi } from 'src/commonServices/admin-api.decorator';
import { NewsletterService } from './newsletter.service';

@ApiTags('Newsletter')
@AdminApi()
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  @Get('subscribers')
  @ApiOperation({ summary: 'Get newsletter subscribers (admin only)' })
  @ApiQuery({ name: 'pageNumber', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  async findSubscribers(@Query() pagination: PaginationDto) {
    return this.newsletterService.findSubscribers(pagination);
  }
}
