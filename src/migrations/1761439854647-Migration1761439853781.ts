import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17614398537811761439854647 implements MigrationInterface {
    name = "Migration17614398537811761439854647";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TYPE "public"."profile_role_enum" AS ENUM('Admin', 'User')`
        );
        await queryRunner.query(
            `ALTER TABLE "profile" ADD "role" "public"."profile_role_enum" NOT NULL DEFAULT 'User'`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profile" DROP COLUMN "role"`);
        await queryRunner.query(`DROP TYPE "public"."profile_role_enum"`);
    }
}
