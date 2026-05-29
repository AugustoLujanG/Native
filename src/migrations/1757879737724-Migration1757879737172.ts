import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17578797371721757879737724 implements MigrationInterface {
    name = "Migration17578797371721757879737724";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TYPE "public"."profile_status_enum" AS ENUM('PRELOAD', 'ACTIVE', 'INACTIVE')`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."profile_tax_identity_type_enum" AS ENUM('CUIL', 'CUIT')`
        );
        await queryRunner.query(
            `CREATE TABLE "profile" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "first_name" character varying NOT NULL, "last_name" character varying NOT NULL, "mail" character varying NOT NULL, "status" "public"."profile_status_enum" NOT NULL, "tax_identity_number" character varying(11), "tax_identity_type" "public"."profile_tax_identity_type_enum", "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_06167db37b69574479fbca756d1" UNIQUE ("mail"), CONSTRAINT "CHK_43259e537a95767231a8f2e578" CHECK (tax_identity_number ~ '^[0-9]+$' AND LENGTH(tax_identity_number) BETWEEN 8 AND 11), CONSTRAINT "PK_3dd8bfc97e4a77c70971591bdcb" PRIMARY KEY ("id"))`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "profile"`);
        await queryRunner.query(`DROP TYPE "public"."profile_tax_identity_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."profile_status_enum"`);
    }
}
