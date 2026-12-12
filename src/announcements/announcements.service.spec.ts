import { Announcement } from '../entities/marketing/announcement.entity';
import { AnnouncementsService } from './announcements.service';

describe('AnnouncementsService.findActive', () => {
  it('returns only active messages in display order', async () => {
    const rows = [
      {
        id: 2,
        message: 'Second',
        position: 2,
        isActive: true,
      },
    ] as Announcement[];
    const repository = {
      findAndCount: jest.fn().mockResolvedValue([rows, rows.length]),
    };
    const service = new AnnouncementsService(repository as never);

    await expect(service.findActive()).resolves.toMatchObject({
      success: true,
      data: { rows, count: 1 },
    });
    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: { isActive: true },
      order: { position: 'ASC', id: 'ASC' },
    });
  });
});
