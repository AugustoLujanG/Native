import {
    Column,
    CreateDateColumn,
    Entity,
    JoinTable,
    ManyToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { VideoLabel } from "./video-label.entity";

@Entity("video")
export class Video {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "youtube_url", nullable: true })
    youtube_url: string | null;

    @Column("varchar", { name: "spotify_url", nullable: true, length: 2048 })
    spotify_url: string | null;

    @Column("varchar", { name: "file_id", nullable: true })
    file_id: string | null;

    @ManyToMany(() => VideoLabel)
    @JoinTable({
        name: "video_labels",
        joinColumn: { name: "video_id", referencedColumnName: "id" },
        inverseJoinColumn: { name: "video_label_id", referencedColumnName: "id" },
    })
    labels: VideoLabel[];

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @Column({ name: "published_at", type: "timestamp", nullable: true })
    published_at: Date | null;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
