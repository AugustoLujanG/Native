import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17723104160181772310416585 implements MigrationInterface {
    name = "Migration17723104160181772310416585";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "meeting" ADD "timezone" character varying(64) NOT NULL`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "meeting" DROP COLUMN "timezone"`);
    }
}
