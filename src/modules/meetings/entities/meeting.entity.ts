import {
    Column,
    CreateDateColumn,
    Entity,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { MeetingStatus } from "../enums/meeting-status.enum";
import { MeetingType } from "../enums/meeting-type.enum";
import { MeetingNotification } from "./meeting-notification.entity";
import { MeetingSubscription } from "./meeting-subscription.entity";

@Entity("meeting")
export class Meeting {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "date", type: "timestamptz" })
    date: Date;

    @Column("varchar", { name: "timezone", length: 64 })
    timezone: string;

    @Column("varchar", { name: "location" })
    location: string;

    @Column("integer", { name: "duration" })
    duration: number;

    @Column("integer", { name: "max_attendees", nullable: true })
    max_attendees: number | null;

    @Column({
        name: "status",
        type: "enum",
        enum: MeetingStatus,
        default: MeetingStatus.SCHEDULED,
    })
    status: MeetingStatus;

    @Column({
        name: "type",
        type: "enum",
        enum: MeetingType,
    })
    type: MeetingType;

    @OneToMany(() => MeetingSubscription, subscription => subscription.meeting)
    subscriptions: MeetingSubscription[];

    @OneToMany(() => MeetingNotification, notification => notification.meeting)
    notifications: MeetingNotification[];

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
