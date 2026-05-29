import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17640159675241764015968484 implements MigrationInterface {
    name = "Migration17640159675241764015968484";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "teaching_request" ADD "profile_id" uuid`);
        await queryRunner.query(
            `ALTER TABLE "teaching_request" ADD CONSTRAINT "FK_d0dd5ed72bbf5b08d5b016e109c" FOREIGN KEY ("profile_id") REFERENCES "profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "teaching_request" DROP CONSTRAINT "FK_d0dd5ed72bbf5b08d5b016e109c"`
        );
        await queryRunner.query(`ALTER TABLE "teaching_request" DROP COLUMN "profile_id"`);
    }
}
