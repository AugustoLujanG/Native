import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity("file")
export class FileEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column("varchar", { name: "filename" })
    filename: string;

    @Column("varchar", { name: "mimetype" })
    mimetype: string;

    @Column("bytea", { name: "data" })
    data: Buffer;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;
}
