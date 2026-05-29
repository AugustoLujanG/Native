import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { MemberType } from "../enums/member-type.enum";

@Entity("member")
export class Member {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({
        name: "type",
        type: "enum",
        enum: MemberType,
    })
    type: MemberType;

    @Column("varchar", { name: "name" })
    name: string;

    @Column("varchar", { name: "image_file_id", nullable: true })
    image_file_id: string | null;

    @Column("int", { name: "order", unique: true })
    order: number;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
