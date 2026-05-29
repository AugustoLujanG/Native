import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17790573075311779057308484 implements MigrationInterface {
    name = 'Migration17790573075311779057308484'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profile" DROP COLUMN "avatar_file_id"`);
        await queryRunner.query(`ALTER TABLE "profile" ADD "avatar_file_id" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profile" DROP COLUMN "avatar_file_id"`);
        await queryRunner.query(`ALTER TABLE "profile" ADD "avatar_file_id" uuid`);
    }

}
