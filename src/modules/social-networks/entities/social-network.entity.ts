import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";

@Entity("social_network")
export class SocialNetwork {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "name" })
    name: string;

    @Column("varchar", { name: "url" })
    url: string;

    @Column("varchar", { name: "color", length: 7 })
    color: string;

    @Column("boolean", { name: "visibility", default: true })
    visibility: boolean;

    @Column("boolean", { name: "coming_soon", default: false })
    coming_soon: boolean;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
