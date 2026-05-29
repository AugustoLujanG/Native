import {
    Column,
    CreateDateColumn,
    Entity,
    JoinTable,
    ManyToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { YouthEducationContentType } from "../enums/youth-education-content-type.enum";
import { YouthEducationSubsection } from "./youth-education-subsection.entity";

@Entity("youth_education_content")
export class YouthEducationContent {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({
        name: "content_type",
        type: "enum",
        enum: YouthEducationContentType,
    })
    content_type: YouthEducationContentType;

    @Column("varchar", { name: "file_id", nullable: true })
    file_id: string | null;

    @Column("varchar", { name: "youtube_url", nullable: true })
    youtube_url: string | null;

    @Column("varchar", { name: "spotify_url", nullable: true, length: 2048 })
    spotify_url: string | null;

    @ManyToMany(() => YouthEducationSubsection)
    @JoinTable({
        name: "youth_education_content_subsections",
        joinColumn: { name: "content_id", referencedColumnName: "id" },
        inverseJoinColumn: { name: "subsection_id", referencedColumnName: "id" },
    })
    subsections: YouthEducationSubsection[];

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
