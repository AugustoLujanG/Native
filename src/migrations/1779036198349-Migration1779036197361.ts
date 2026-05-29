import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17790361973611779036198349 implements MigrationInterface {
    name = 'Migration17790361973611779036198349'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "teaching_request" ADD "teacher_name" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "teaching_request" ADD "description" text NOT NULL`);
        await queryRunner.query(`ALTER TABLE "teaching_request" ADD "file_id" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "teaching_request" DROP COLUMN "file_id"`);
        await queryRunner.query(`ALTER TABLE "teaching_request" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "teaching_request" DROP COLUMN "teacher_name"`);
    }

}
