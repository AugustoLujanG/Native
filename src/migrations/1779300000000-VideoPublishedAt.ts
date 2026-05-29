import { MigrationInterface, QueryRunner } from "typeorm";

export class VideoPublishedAt1779300000000 implements MigrationInterface {
    name = "VideoPublishedAt1779300000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "video" ADD "published_at" TIMESTAMP`);
        await queryRunner.query(`UPDATE "video" SET "published_at" = "created_at"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "video" DROP COLUMN "published_at"`);
    }
}
