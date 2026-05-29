import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17646241099321764624111115 implements MigrationInterface {
    name = "Migration17646241099321764624111115";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "volunteer" DROP COLUMN "file_id"`);
        await queryRunner.query(`ALTER TABLE "volunteer" ADD "file_id" character varying`);
        await queryRunner.query(`ALTER TABLE "video" DROP COLUMN "file_id"`);
        await queryRunner.query(`ALTER TABLE "video" ADD "file_id" character varying`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "image_file_id"`);
        await queryRunner.query(`ALTER TABLE "product" ADD "image_file_id" character varying`);
        await queryRunner.query(`ALTER TABLE "member" DROP COLUMN "image_file_id"`);
        await queryRunner.query(`ALTER TABLE "member" ADD "image_file_id" character varying`);
        await queryRunner.query(`ALTER TABLE "multimedia_content" DROP COLUMN "file_id"`);
        await queryRunner.query(`ALTER TABLE "multimedia_content" ADD "file_id" character varying`);
        await queryRunner.query(`ALTER TABLE "bibliography" DROP COLUMN "book_cover_file_id"`);
        await queryRunner.query(
            `ALTER TABLE "bibliography" ADD "book_cover_file_id" character varying`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "bibliography" DROP COLUMN "book_cover_file_id"`);
        await queryRunner.query(`ALTER TABLE "bibliography" ADD "book_cover_file_id" uuid`);
        await queryRunner.query(`ALTER TABLE "multimedia_content" DROP COLUMN "file_id"`);
        await queryRunner.query(`ALTER TABLE "multimedia_content" ADD "file_id" uuid`);
        await queryRunner.query(`ALTER TABLE "member" DROP COLUMN "image_file_id"`);
        await queryRunner.query(`ALTER TABLE "member" ADD "image_file_id" uuid`);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "image_file_id"`);
        await queryRunner.query(`ALTER TABLE "product" ADD "image_file_id" uuid`);
        await queryRunner.query(`ALTER TABLE "video" DROP COLUMN "file_id"`);
        await queryRunner.query(`ALTER TABLE "video" ADD "file_id" uuid`);
        await queryRunner.query(`ALTER TABLE "volunteer" DROP COLUMN "file_id"`);
        await queryRunner.query(`ALTER TABLE "volunteer" ADD "file_id" uuid`);
    }
}
