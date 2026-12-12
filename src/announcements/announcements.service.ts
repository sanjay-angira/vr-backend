import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
} from '../dto/announcement.dto';
import { Announcement } from '../entities/marketing/announcement.entity';
import { successResponse } from '../commonServices/response.service';

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private readonly announcementRepository: Repository<Announcement>,
  ) {}

  async findAll() {
    const [rows, count] = await this.announcementRepository.findAndCount({
      order: { position: 'ASC', id: 'ASC' },
    });

    return successResponse(
      { rows, count },
      'Announcements retrieved successfully',
    );
  }

  async findActive() {
    const [rows, count] = await this.announcementRepository.findAndCount({
      where: { isActive: true },
      order: { position: 'ASC', id: 'ASC' },
    });

    return successResponse(
      { rows, count },
      'Active announcements retrieved successfully',
    );
  }

  async findOne(id: number) {
    const announcement = await this.announcementRepository.findOne({
      where: { id },
    });
    if (!announcement) {
      throw new NotFoundException('Announcement not found');
    }

    return successResponse(announcement, 'Announcement retrieved successfully');
  }

  async create(dto: CreateAnnouncementDto) {
    const message = typeof dto.message === 'string' ? dto.message.trim() : '';
    if (!message) {
      throw new BadRequestException('Message must not be empty');
    }

    const latest =
      dto.position === undefined
        ? await this.announcementRepository.findOne({
            order: { position: 'DESC', id: 'DESC' },
          })
        : null;
    const announcement = this.announcementRepository.create({
      message,
      position: dto.position ?? (latest?.position ?? 0) + 1,
      isActive: dto.isActive ?? true,
    });
    const saved = await this.announcementRepository.save(announcement);

    return successResponse(saved, 'Announcement created successfully');
  }

  async update(id: number, dto: UpdateAnnouncementDto) {
    const announcement = await this.announcementRepository.findOne({
      where: { id },
    });
    if (!announcement) {
      throw new NotFoundException('Announcement not found');
    }

    if (dto.message !== undefined) {
      if (typeof dto.message !== 'string' || !dto.message.trim()) {
        throw new BadRequestException('Message must not be empty');
      }
      announcement.message = dto.message.trim();
    }
    if (dto.position !== undefined) {
      if (!Number.isInteger(dto.position) || dto.position < 0) {
        throw new BadRequestException(
          'Position must be a non-negative integer',
        );
      }
      announcement.position = dto.position;
    }
    if (dto.isActive !== undefined) {
      if (typeof dto.isActive !== 'boolean') {
        throw new BadRequestException('isActive must be a boolean');
      }
      announcement.isActive = dto.isActive;
    }

    const saved = await this.announcementRepository.save(announcement);
    return successResponse(saved, 'Announcement updated successfully');
  }

  async remove(id: number) {
    const announcement = await this.announcementRepository.findOne({
      where: { id },
    });
    if (!announcement) {
      throw new NotFoundException('Announcement not found');
    }
    await this.announcementRepository.remove(announcement);

    return successResponse(null, 'Announcement deleted successfully');
  }
}
