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
import { GradeLevel } from "../enums/grade-level.enum";
import { RequestType } from "../enums/request-type.enum";
import { TeachingRequestStatus } from "../enums/teaching-request-status.enum";

@Entity("teaching_request")
export class TeachingRequest {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "institution_name" })
    institution_name: string;

    @Column("varchar", { name: "teacher_name" })
    teacher_name: string;

    @Column("varchar", { name: "email" })
    email: string;

    @Column("uuid", { name: "profile_id", nullable: true })
    profile_id: string | null;

    @ManyToOne(() => Profile, { nullable: true })
    @JoinColumn({ name: "profile_id" })
    submitter: Profile | null;

    @Column("varchar", { name: "phone" })
    phone: string;

    @Column({
        name: "grade_level",
        type: "enum",
        enum: GradeLevel,
    })
    grade_level: GradeLevel;

    @Column("integer", { name: "number_of_students", nullable: true })
    number_of_students: number | null;

    @Column({
        name: "type_of_requesting",
        type: "enum",
        enum: RequestType,
    })
    type_of_requesting: RequestType;

    @Column("text", { name: "description" })
    description: string;

    @Column("varchar", { name: "file_id", nullable: true })
    file_id: string | null;

    @Column({
        name: "status",
        type: "enum",
        enum: TeachingRequestStatus,
        default: TeachingRequestStatus.PENDING,
    })
    status: TeachingRequestStatus;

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
