import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";

@Entity("youth_education_subsection")
export class YouthEducationSubsection {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "name", unique: true })
    name: string;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
