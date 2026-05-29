import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { Profile } from "../../profile/entities/profile.entity";
import { Meeting } from "./meeting.entity";

@Entity("meeting_subscription")
export class MeetingSubscription {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("uuid", { name: "meeting_id" })
    meeting_id: string;

    @ManyToOne(() => Meeting, meeting => meeting.subscriptions)
    @JoinColumn({ name: "meeting_id" })
    meeting: Meeting;

    @Column("uuid", { name: "profile_id", nullable: true })
    profile_id: string | null;

    @ManyToOne(() => Profile, { nullable: true })
    @JoinColumn({ name: "profile_id" })
    profile: Profile | null;

    @Column("varchar", { name: "email" })
    email: string;

    @Column("boolean", { name: "notifications_enabled", default: true })
    notifications_enabled: boolean;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
