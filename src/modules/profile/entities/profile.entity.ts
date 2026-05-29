import {
    Check,
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { UserGroup } from "../../keycloak/enums/groups.enum";
import { ProfileStatus, TaxIdentityType } from "../enums/profile.enum";

@Entity("profile")
@Check("tax_identity_number ~ '^[0-9]+$' AND LENGTH(tax_identity_number) BETWEEN 8 AND 11")
export class Profile {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "avatar_file_id", nullable: true })
    avatar_file_id: string | null;

    @Column("varchar", { name: "first_name" })
    first_name: string;

    @Column("varchar", { name: "last_name" })
    last_name: string;

    @Column("varchar", { unique: true })
    mail: string;

    @Column({ name: "status", type: "enum", enum: ProfileStatus })
    status: ProfileStatus;

    @Column({ name: "role", type: "enum", enum: UserGroup, default: UserGroup.USER })
    role: UserGroup;

    @Column({
        name: "tax_identity_number",
        type: "varchar",
        length: 11,
        nullable: true,
    })
    tax_identity_number: string;

    @Column({
        name: "tax_identity_type",
        type: "enum",
        enum: TaxIdentityType,
        nullable: true,
    })
    tax_identity_type: TaxIdentityType;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
