import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17790456482511779045649413 implements MigrationInterface {
    name = 'Migration17790456482511779045649413'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "admin_request_notification_recipient" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "profile_id" uuid NOT NULL, "created_by" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_2d9988e24e5dfde6aaa21c642f3" UNIQUE ("email"), CONSTRAINT "PK_4b6987467ad4a0a4e986b941c12" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "admin_request_notification_recipient" ADD CONSTRAINT "FK_065f3f2712a721d85a4b7ea34c7" FOREIGN KEY ("profile_id") REFERENCES "profile"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "admin_request_notification_recipient" DROP CONSTRAINT "FK_065f3f2712a721d85a4b7ea34c7"`);
        await queryRunner.query(`DROP TABLE "admin_request_notification_recipient"`);
    }

}
