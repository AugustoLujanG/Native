import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { EntityType } from "../enums/entity-type.enum";
import { LanguageCode } from "../enums/language-code.enum";
import { TranslationKey } from "../enums/translation-key.enum";

@Entity("translation")
@Index(["entity_type", "entity_id", "language_code", "key"], { unique: true })
export class Translation {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({
        name: "entity_type",
        type: "enum",
        enum: EntityType,
    })
    entity_type: EntityType;

    @Column({ name: "entity_id", type: "uuid" })
    entity_id: string;

    @Column({
        name: "language_code",
        type: "enum",
        enum: LanguageCode,
    })
    language_code: LanguageCode;

    @Column({
        name: "key",
        type: "enum",
        enum: TranslationKey,
    })
    key: TranslationKey;

    @Column("text", { name: "value" })
    value: string;

    @CreateDateColumn({ name: "created_at" })
    created_at: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updated_at: Date;
}
