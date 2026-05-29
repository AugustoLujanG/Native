import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17778382494921777838250388 implements MigrationInterface {
    name = 'Migration17778382494921777838250388'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "newsletter_subscriber" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying(320) NOT NULL, "profile_id" uuid, "first_name" character varying(200), "last_name" character varying(200), "unsubscribe_token" character varying(128) NOT NULL, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_c7c77fa243eefb2415b13f1b4e4" UNIQUE ("email"), CONSTRAINT "UQ_183787016605fb319f4cc9100c9" UNIQUE ("unsubscribe_token"), CONSTRAINT "PK_673f5f9a16ef0e216059224e02f" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "newsletter_subscriber"`);
    }

}
