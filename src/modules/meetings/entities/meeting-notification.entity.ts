import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { NotificationType } from "../../notifications/enums/notification-type.enum";
import { Profile } from "../../profile/entities/profile.entity";
import { Meeting } from "./meeting.entity";

@Entity("meeting_notification")
export class MeetingNotification {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("uuid", { name: "meeting_id" })
    meeting_id: string;

    @ManyToOne(() => Meeting, meeting => meeting.notifications)
    @JoinColumn({ name: "meeting_id" })
    meeting: Meeting;

    @Column("uuid", { name: "profile_id", nullable: true })
    profile_id: string | null;

    @ManyToOne(() => Profile, { nullable: true })
    @JoinColumn({ name: "profile_id" })
    profile: Profile | null;

    @Column("varchar", { name: "email" })
    email: string;

    @Column({
        name: "type",
        type: "enum",
        enum: NotificationType,
    })
    type: NotificationType;

    @Column("timestamp", { name: "sent_at" })
    sent_at: Date;

    @Column("uuid", { name: "sent_by", nullable: true })
    sent_by: string | null;

    @ManyToOne(() => Profile, { nullable: true })
    @JoinColumn({ name: "sent_by" })
    sender: Profile | null;
}
