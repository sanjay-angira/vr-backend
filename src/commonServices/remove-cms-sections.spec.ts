import { DataSource } from 'typeorm';
import { removeCmsSections } from './remove-cms-sections';

describe('removeCmsSections', () => {
  it('drops CMS section links, tables, enum and owning relation columns', async () => {
    const query = jest.fn().mockResolvedValue(undefined);

    await removeCmsSections({ query } as unknown as DataSource);

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'ALTER TABLE IF EXISTS public."product" DROP COLUMN IF EXISTS "sectionId"',
      ),
    );
    expect(query).toHaveBeenCalledWith(
      'DROP TABLE IF EXISTS public.cms_section_products CASCADE',
    );
    expect(query).toHaveBeenCalledWith(
      'DROP TABLE IF EXISTS public.cms_sections CASCADE',
    );
    expect(query).toHaveBeenCalledWith(
      'DROP TYPE IF EXISTS public.cms_sections_type_enum',
    );
  });
});
