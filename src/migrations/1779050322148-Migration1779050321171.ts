import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17790503211711779050322148 implements MigrationInterface {
    name = 'Migration17790503211711779050322148'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profile" ADD "avatar_file_id" uuid`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profile" DROP COLUMN "avatar_file_id"`);
    }

}
