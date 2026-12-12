import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Category } from '../productCategory/category.entity';
import { Product } from './product.entity';
import { ProductVariant } from './product-variants.entity';

export enum DiscountType {
  PERCENTAGE = 'percentage',
  FIXED = 'fixed',
}

@Entity('offers')
export class Offer {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', nullable: true })
  offerName!: string;

  @Column({ type: 'varchar', nullable: true, unique: true })
  offerSlug!: string;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  desktopImage!: string | null;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  tabletImage!: string | null;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  mobileImage!: string | null;

  @Column({
    type: 'enum',
    enum: DiscountType,
    default: DiscountType.PERCENTAGE,
  })
  discountType!: DiscountType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  discountValue!: number;

  @Column({ type: 'timestamp', nullable: true })
  startDate!: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  endDate!: Date | null;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false })
  timeBased!: boolean;

  @Column({ type: 'boolean', default: false })
  useAsHeroBanner!: boolean;

  @OneToMany(() => Category, (category: Category) => category.categoryOffer)
  categories!: Category[];

  @OneToMany(() => Product, (product: Product) => product.productOffer)
  products!: Product[];

  @OneToMany(
    () => ProductVariant,
    (productVariant: ProductVariant) => productVariant.productVariantOffer,
  )
  productVariants!: ProductVariant[];

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt!: Date;
}
