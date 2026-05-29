import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm";
import { Profile } from "../../profile/entities/profile.entity";
import { Currency } from "../../shared/enums/currency.enum";

@Entity("donation")
export class Donation {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("decimal", { name: "amount", precision: 10, scale: 2 })
    amount: number;

    @Column({
        name: "currency",
        type: "enum",
        enum: Currency,
    })
    currency: Currency;

    @Column("varchar", { name: "name" })
    name: string;

    @Column("varchar", { name: "email" })
    email: string;

    @Column("text", { name: "message", nullable: true })
    message: string | null;

    @Column("uuid", { name: "profile_id", nullable: true })
    profile_id: string | null;

    @ManyToOne(() => Profile, { nullable: true })
    @JoinColumn({ name: "profile_id" })
    profile: Profile | null;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;
}
