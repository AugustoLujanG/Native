import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { MultimediaType } from "../enums/multimedia-type.enum";

@Entity("multimedia_content")
export class MultimediaContent {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "file_id", nullable: true })
    file_id: string | null;

    @Column({
        name: "type",
        type: "enum",
        enum: MultimediaType,
    })
    type: MultimediaType;

    /** When set, the item points to an article hosted elsewhere (no local media required). */
    @Column("varchar", { name: "external_url", nullable: true })
    external_url: string | null;

    /** Fecha de publicación en el medio externo (enlaces de prensa). */
    @Column({ name: "published_at", type: "timestamp", nullable: true })
    published_at: Date | null;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
