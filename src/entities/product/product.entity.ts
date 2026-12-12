import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToMany,
  JoinTable,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { ProductVariant } from './product-variants.entity';
import { Tags } from './tags.entity';
import { Review } from './review.entity';
import { Category } from '../productCategory/category.entity';
import { Offer } from './offer.entity';
import { Faq } from './faq.entity';
import { ProductSeo } from './product-seo.entity';
import { CategoryAttribute } from '../productCategory/category-attribute.entity';
import { ProductAttribute } from './product-attribute.entity';
import { Warehouse } from './warehouse.entity';

@Entity('product')
export class Product {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', nullable: true })
  productName!: string;

  @Column({ type: 'varchar', nullable: true, unique: true })
  productSlug!: string;

  @Column({ type: 'varchar', nullable: true })
  shortDescription!: string | null;

  @Column({ type: 'varchar', nullable: true })
  description!: string | null;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  certificate!: string | null;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  productVideo!: string | null;

  @Column({ type: 'boolean', default: true, nullable: false })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false, nullable: false })
  isFeatured!: boolean;

  @Column({ type: 'boolean', default: false, nullable: false })
  newArrival!: boolean;

  @Column({ type: 'boolean', default: false, nullable: false })
  bestSeller!: boolean;

  @Column({ type: 'integer', default: 0 })
  position!: number;

  @ManyToOne(() => Category, { eager: true })
  category!: Category;

  @Column({ name: 'warehouseId', type: 'int', nullable: true })
  warehouseId!: number | null;

  @ManyToOne(() => Warehouse, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'warehouseId' })
  warehouse!: Warehouse | null;

  @OneToMany(() => ProductVariant, (variant) => variant.product, {
    cascade: true,
    eager: true,
  })
  variants!: ProductVariant[];

  @ManyToOne(() => Offer, (offer) => offer.products, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'offerId' })
  productOffer!: Offer | null;

  @OneToMany(() => Tags, (tag) => tag.product, { cascade: true, eager: true })
  productTags!: Tags[];

  @OneToOne(() => ProductSeo, (seo) => seo.product, { cascade: true })
  seo!: ProductSeo;

  @ManyToMany(() => Product, (product) => product.relatedTo)
  @JoinTable()
  frequentlyBoughtTogether!: Product[];

  @ManyToMany(() => Product, (product) => product.frequentlyBoughtTogether)
  relatedTo!: Product[];

  @OneToMany(() => Faq, (faq) => faq.product, { cascade: true })
  faqs!: Faq[];

  @OneToMany(() => Review, (review) => review.product, {
    cascade: true,
    eager: true,
  })
  reviews!: Review[];

  @OneToMany(() => ProductAttribute, (pa) => pa.product)
  productAttributes!: ProductAttribute[];

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt!: Date;
}
