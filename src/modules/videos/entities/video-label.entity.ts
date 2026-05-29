import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";

@Entity("video_label")
export class VideoLabel {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "name", unique: true })
    name: string;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
