import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { CoverType } from "../enums/cover-type.enum";
import { Currency } from "../../shared/enums/currency.enum";

@Entity("bibliography")
export class Bibliography {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "title" })
    title: string;

    @Column("varchar", { name: "author" })
    author: string;

    @Column("text", { name: "description", nullable: true })
    description: string | null;

    @Column("varchar", { name: "book_cover_file_id", nullable: true })
    book_cover_file_id: string | null;

    @Column("varchar", { name: "book_cover_url", nullable: true })
    book_cover_url: string | null;

    @Column({
        name: "cover_type",
        type: "enum",
        enum: CoverType,
        nullable: true,
    })
    cover_type: CoverType | null;

    @Column("varchar", { name: "link" })
    link: string;

    @Column("decimal", { name: "price", precision: 10, scale: 2 })
    price: number;

    @Column({
        name: "currency",
        type: "enum",
        enum: Currency,
    })
    currency: Currency;

    @Column("varchar", { name: "isbn", nullable: true })
    isbn: string | null;

    @Column("integer", { name: "year", nullable: true })
    year: number | null;

    @Column("integer", { name: "pages", nullable: true })
    pages: number | null;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
