import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17752361968821775236197676 implements MigrationInterface {
    name = "Migration17752361968821775236197676";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "volunteer" ADD "profile_id" uuid`);
        await queryRunner.query(
            `ALTER TABLE "volunteer" ADD CONSTRAINT "FK_33a3a098b211e5685669ae0647e" FOREIGN KEY ("profile_id") REFERENCES "profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "volunteer" DROP CONSTRAINT "FK_33a3a098b211e5685669ae0647e"`
        );
        await queryRunner.query(`ALTER TABLE "volunteer" DROP COLUMN "profile_id"`);
    }
}
