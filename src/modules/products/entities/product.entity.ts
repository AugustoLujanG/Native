import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";

@Entity("product")
export class Product {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("decimal", { name: "price", precision: 10, scale: 2 })
    price: number;

    @Column("integer", { name: "stock" })
    stock: number;

    @Column("varchar", { name: "image_file_id", nullable: true })
    image_file_id: string | null;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
