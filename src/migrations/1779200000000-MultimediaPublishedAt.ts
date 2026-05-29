import { MigrationInterface, QueryRunner } from "typeorm";

export class MultimediaPublishedAt1779200000000 implements MigrationInterface {
    name = "MultimediaPublishedAt1779200000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "multimedia_content" ADD "published_at" TIMESTAMP`);
        await queryRunner.query(
            `UPDATE "multimedia_content" SET "published_at" = "created_at" WHERE "external_url" IS NOT NULL`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "multimedia_content" DROP COLUMN "published_at"`);
    }
}
