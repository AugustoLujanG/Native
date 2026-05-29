import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm";
import { Profile } from "../../profile/entities/profile.entity";

@Entity("admin_request_notification_recipient")
export class AdminRequestNotificationRecipient {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { unique: true })
    email: string;

    @Column("uuid", { name: "profile_id" })
    profile_id: string;

    @ManyToOne(() => Profile, { onDelete: "CASCADE" })
    @JoinColumn({ name: "profile_id" })
    profile: Profile;

    @Column("uuid", { name: "created_by", nullable: true })
    created_by: string | null;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;
}
