import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17760252670791776025267957 implements MigrationInterface {
    name = "Migration17760252670791776025267957";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "youth_education_content" ADD "spotify_url" character varying(2048)`
        );
        await queryRunner.query(`ALTER TABLE "video" ADD "spotify_url" character varying(2048)`);
        await queryRunner.query(
            `ALTER TABLE "multimedia_content" ADD "external_url" character varying`
        );
        await queryRunner.query(
            `ALTER TYPE "public"."youth_education_content_content_type_enum" RENAME TO "youth_education_content_content_type_enum_old"`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."youth_education_content_content_type_enum" AS ENUM('IMAGE', 'SPOTIFY', 'VIDEO_FILE', 'YOUTUBE')`
        );
        await queryRunner.query(
            `ALTER TABLE "youth_education_content" ALTER COLUMN "content_type" TYPE "public"."youth_education_content_content_type_enum" USING "content_type"::"text"::"public"."youth_education_content_content_type_enum"`
        );
        await queryRunner.query(
            `DROP TYPE "public"."youth_education_content_content_type_enum_old"`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TYPE "public"."youth_education_content_content_type_enum_old" AS ENUM('IMAGE', 'VIDEO_FILE', 'YOUTUBE')`
        );
        await queryRunner.query(
            `ALTER TABLE "youth_education_content" ALTER COLUMN "content_type" TYPE "public"."youth_education_content_content_type_enum_old" USING "content_type"::"text"::"public"."youth_education_content_content_type_enum_old"`
        );
        await queryRunner.query(`DROP TYPE "public"."youth_education_content_content_type_enum"`);
        await queryRunner.query(
            `ALTER TYPE "public"."youth_education_content_content_type_enum_old" RENAME TO "youth_education_content_content_type_enum"`
        );
        await queryRunner.query(`ALTER TABLE "multimedia_content" DROP COLUMN "external_url"`);
        await queryRunner.query(`ALTER TABLE "video" DROP COLUMN "spotify_url"`);
        await queryRunner.query(`ALTER TABLE "youth_education_content" DROP COLUMN "spotify_url"`);
    }
}
