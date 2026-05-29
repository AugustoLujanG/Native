import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";

@Entity("newsletter_subscriber")
export class NewsletterSubscriber {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ type: "varchar", length: 320, unique: true })
    email: string;

    @Column({ name: "profile_id", type: "uuid", nullable: true })
    profile_id: string | null;

    @Column({ name: "first_name", type: "varchar", length: 200, nullable: true })
    first_name: string | null;

    @Column({ name: "last_name", type: "varchar", length: 200, nullable: true })
    last_name: string | null;

    @Column({ name: "unsubscribe_token", type: "varchar", length: 128, unique: true })
    unsubscribe_token: string;

    @Column({ type: "boolean", default: true })
    active: boolean;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
