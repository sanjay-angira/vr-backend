import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CategorySeo } from './category-seo.entity';
import { Offer } from '../product/offer.entity';
import { CategoryAttribute } from './category-attribute.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', unique: true, length: 255, nullable: true })
  categoryName!: string;

  @Column({ type: 'varchar', unique: true, length: 255, nullable: true })
  categorySlug!: string;

  @Column({ type: 'varchar', nullable: true })
  shortDescription!: string;

  @Column({ type: 'varchar', nullable: true })
  description!: string;

  // Category banner image for desktop 3:1 (uploaded as WebP).
  @Column({ type: 'varchar', length: 2048, nullable: true })
  desktopImage!: string | null;

  // Category banner image for tablet 2:1 (uploaded as WebP).
  @Column({ type: 'varchar', length: 2048, nullable: true })
  tabletImage!: string | null;

  // Category banner image for mobile 1:1 (uploaded as WebP).
  @Column({ type: 'varchar', length: 2048, nullable: true })
  mobileImage!: string | null;

  // Category image 3:2
  @Column({ type: 'varchar', length: 2048, nullable: true })
  image3x2!: string | null;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  video!: string | null;

  // Category image URL (uploaded as WebP).
  @Column({ type: 'varchar', length: 2048, nullable: true })
  image!: string | null;

  // Category icon URL uploaded from the admin form.
  @Column({ type: 'varchar', length: 2048, nullable: true })
  categoryIcon!: string | null;

  @Column({ type: 'integer', default: 0 })
  position!: number;

  @OneToOne(() => CategorySeo, (seo) => seo.category, {
    cascade: true,
    eager: false,
  })
  seo!: CategorySeo;

  @ManyToOne(() => Category, (cat: Category) => cat.children)
  parent!: Category | null;

  @OneToMany(() => Category, (cat: Category) => cat.parent)
  children!: Category[];

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false })
  showOnHomePage!: boolean;

  @Column({ type: 'boolean', default: false })
  useAsHeroBanner!: boolean;

  @ManyToOne(() => Offer, (offer) => offer.categories, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'offerId' })
  categoryOffer!: Offer | null;


  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt!: Date;
}
