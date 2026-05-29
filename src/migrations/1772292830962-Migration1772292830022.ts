import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17722928300221772292830962 implements MigrationInterface {
    name = "Migration17722928300221772292830962";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."UQ_member_order"`);
        await queryRunner.query(
            `CREATE TYPE "public"."meeting_type_enum" AS ENUM('EVENT', 'VOLUNTEER')`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting" ADD "type" "public"."meeting_type_enum" NOT NULL`
        );
        await queryRunner.query(
            `ALTER TABLE "member" ADD CONSTRAINT "UQ_c019e80d59fc0fbdf7a07c9e962" UNIQUE ("order")`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "member" DROP CONSTRAINT "UQ_c019e80d59fc0fbdf7a07c9e962"`
        );
        await queryRunner.query(`ALTER TABLE "meeting" DROP COLUMN "type"`);
        await queryRunner.query(`DROP TYPE "public"."meeting_type_enum"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_member_order" ON "member" ("order") `);
    }
}
