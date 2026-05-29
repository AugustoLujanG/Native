import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17743010088541774301009769 implements MigrationInterface {
    name = "Migration17743010088541774301009769";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TABLE "youth_education_subsection" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_6372832991f8d7c0b1ed0c4a9cf" UNIQUE ("name"), CONSTRAINT "PK_87f76c7668741e81423c4e45f7d" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."youth_education_content_content_type_enum" AS ENUM('IMAGE', 'VIDEO_FILE', 'YOUTUBE')`
        );
        await queryRunner.query(
            `CREATE TABLE "youth_education_content" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "content_type" "public"."youth_education_content_content_type_enum" NOT NULL, "file_id" character varying, "youtube_url" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_385d730b9941048ec877a896261" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "youth_education_content_subsections" ("content_id" uuid NOT NULL, "subsection_id" uuid NOT NULL, CONSTRAINT "PK_8cd2487ef8b7257fb842c700c27" PRIMARY KEY ("content_id", "subsection_id"))`
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_f1993b1aa12828f315c6cd8434" ON "youth_education_content_subsections" ("content_id") `
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_1781c413d3dc32218b19bcd237" ON "youth_education_content_subsections" ("subsection_id") `
        );
        await queryRunner.query(`ALTER TABLE "multimedia_content" DROP COLUMN "youtube_url"`);
        await queryRunner.query(`ALTER TABLE "video_label" ADD "name" character varying NOT NULL`);
        await queryRunner.query(
            `ALTER TABLE "video_label" ADD CONSTRAINT "UQ_39fba5676fcf76bf4c79920c928" UNIQUE ("name")`
        );
        await queryRunner.query(`DROP INDEX "public"."IDX_74174990e3c92b6ffcda321bb7"`);
        await queryRunner.query(
            `ALTER TYPE "public"."translation_entity_type_enum" RENAME TO "translation_entity_type_enum_old"`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."translation_entity_type_enum" AS ENUM('MEETING', 'MEMBER', 'MULTIMEDIA_CONTENT', 'PLAN', 'PLAN_INCLUDED_ITEM', 'PRODUCT', 'SOCIAL_NETWORK', 'VIDEO', 'VIDEO_LABEL', 'YOUTH_EDUCATION_CONTENT', 'YOUTH_EDUCATION_SUBSECTION')`
        );
        await queryRunner.query(
            `ALTER TABLE "translation" ALTER COLUMN "entity_type" TYPE "public"."translation_entity_type_enum" USING "entity_type"::"text"::"public"."translation_entity_type_enum"`
        );
        await queryRunner.query(`DROP TYPE "public"."translation_entity_type_enum_old"`);
        await queryRunner.query(
            `CREATE UNIQUE INDEX "IDX_74174990e3c92b6ffcda321bb7" ON "translation" ("entity_type", "entity_id", "language_code", "key") `
        );
        await queryRunner.query(
            `ALTER TABLE "youth_education_content_subsections" ADD CONSTRAINT "FK_f1993b1aa12828f315c6cd84341" FOREIGN KEY ("content_id") REFERENCES "youth_education_content"("id") ON DELETE CASCADE ON UPDATE CASCADE`
        );
        await queryRunner.query(
            `ALTER TABLE "youth_education_content_subsections" ADD CONSTRAINT "FK_1781c413d3dc32218b19bcd2375" FOREIGN KEY ("subsection_id") REFERENCES "youth_education_subsection"("id") ON DELETE CASCADE ON UPDATE CASCADE`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "youth_education_content_subsections" DROP CONSTRAINT "FK_1781c413d3dc32218b19bcd2375"`
        );
        await queryRunner.query(
            `ALTER TABLE "youth_education_content_subsections" DROP CONSTRAINT "FK_f1993b1aa12828f315c6cd84341"`
        );
        await queryRunner.query(`DROP INDEX "public"."IDX_74174990e3c92b6ffcda321bb7"`);
        await queryRunner.query(
            `CREATE TYPE "public"."translation_entity_type_enum_old" AS ENUM('MEMBER', 'VIDEO', 'PRODUCT', 'MEETING', 'MULTIMEDIA_CONTENT', 'SOCIAL_NETWORK', 'PLAN', 'VIDEO_LABEL', 'PLAN_INCLUDED_ITEM')`
        );
        await queryRunner.query(
            `ALTER TABLE "translation" ALTER COLUMN "entity_type" TYPE "public"."translation_entity_type_enum_old" USING "entity_type"::"text"::"public"."translation_entity_type_enum_old"`
        );
        await queryRunner.query(`DROP TYPE "public"."translation_entity_type_enum"`);
        await queryRunner.query(
            `ALTER TYPE "public"."translation_entity_type_enum_old" RENAME TO "translation_entity_type_enum"`
        );
        await queryRunner.query(
            `CREATE UNIQUE INDEX "IDX_74174990e3c92b6ffcda321bb7" ON "translation" ("entity_id", "entity_type", "key", "language_code") `
        );
        await queryRunner.query(
            `ALTER TABLE "video_label" DROP CONSTRAINT "UQ_39fba5676fcf76bf4c79920c928"`
        );
        await queryRunner.query(`ALTER TABLE "video_label" DROP COLUMN "name"`);
        await queryRunner.query(
            `ALTER TABLE "multimedia_content" ADD "youtube_url" character varying`
        );
        await queryRunner.query(`DROP INDEX "public"."IDX_1781c413d3dc32218b19bcd237"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f1993b1aa12828f315c6cd8434"`);
        await queryRunner.query(`DROP TABLE "youth_education_content_subsections"`);
        await queryRunner.query(`DROP TABLE "youth_education_content"`);
        await queryRunner.query(`DROP TYPE "public"."youth_education_content_content_type_enum"`);
        await queryRunner.query(`DROP TABLE "youth_education_subsection"`);
    }
}
