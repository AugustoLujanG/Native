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
import { VolunteerStatus } from "../enums/volunteer-status.enum";

@Entity("volunteer")
export class Volunteer {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "name" })
    name: string;

    @Column("varchar", { name: "lastname" })
    lastname: string;

    @Column("varchar", { name: "email" })
    email: string;

    @Column("varchar", { name: "phone" })
    phone: string;

    @Column("text", { name: "description" })
    description: string;

    /** Submitter profile (Keycloak `sub`); null for anonymous applications. */
    @Column("uuid", { name: "profile_id", nullable: true })
    profile_id: string | null;

    @ManyToOne(() => Profile, { nullable: true })
    @JoinColumn({ name: "profile_id" })
    submitter: Profile | null;

    @Column("varchar", { name: "file_id", nullable: true })
    file_id: string | null;

    @Column({
        name: "status",
        type: "enum",
        enum: VolunteerStatus,
        default: VolunteerStatus.PENDING,
    })
    status: VolunteerStatus;

    @Column("uuid", { name: "reviewed_by", nullable: true })
    reviewed_by: string | null;

    @ManyToOne(() => Profile, { nullable: true })
    @JoinColumn({ name: "reviewed_by" })
    reviewer: Profile | null;

    @Column("timestamp", { name: "reviewed_at", nullable: true })
    reviewed_at: Date | null;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
