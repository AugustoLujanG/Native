import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration17633240412211763324041744 implements MigrationInterface {
    name = "Migration17633240412211763324041744";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TYPE "public"."volunteer_status_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED')`
        );
        await queryRunner.query(
            `CREATE TABLE "volunteer" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "lastname" character varying NOT NULL, "email" character varying NOT NULL, "phone" character varying NOT NULL, "description" text NOT NULL, "file_id" uuid, "status" "public"."volunteer_status_enum" NOT NULL DEFAULT 'PENDING', "reviewed_by" uuid, "reviewed_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_76924da1998b3e07025e04c4d3c" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "video_label" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_cb58407551f39f22ac8df128152" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "video" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "youtube_url" character varying, "file_id" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_1a2f3856250765d72e7e1636c8e" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."translation_entity_type_enum" AS ENUM('MEMBER', 'VIDEO', 'PRODUCT', 'MEETING', 'MULTIMEDIA_CONTENT', 'SOCIAL_NETWORK', 'PLAN', 'VIDEO_LABEL', 'PLAN_INCLUDED_ITEM')`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."translation_language_code_enum" AS ENUM('en', 'es', 'fr', 'it')`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."translation_key_enum" AS ENUM('position', 'description', 'title', 'subtitle', 'content', 'label', 'item_name')`
        );
        await queryRunner.query(
            `CREATE TABLE "translation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "entity_type" "public"."translation_entity_type_enum" NOT NULL, "entity_id" uuid NOT NULL, "language_code" "public"."translation_language_code_enum" NOT NULL, "key" "public"."translation_key_enum" NOT NULL, "value" text NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7aef875e43ab80d34a0cdd39c70" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE UNIQUE INDEX "IDX_74174990e3c92b6ffcda321bb7" ON "translation" ("entity_type", "entity_id", "language_code", "key") `
        );
        await queryRunner.query(
            `CREATE TYPE "public"."teaching_request_grade_level_enum" AS ENUM('ELEMENTARY', 'MIDDLE_SCHOOL', 'HIGH_SCHOOL', 'UNIVERSITY')`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."teaching_request_type_of_requesting_enum" AS ENUM('REQUEST_MATERIAL', 'SUGGEST_MATERIAL', 'REQUEST_VISIT')`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."teaching_request_status_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED')`
        );
        await queryRunner.query(
            `CREATE TABLE "teaching_request" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "institution_name" character varying NOT NULL, "email" character varying NOT NULL, "phone" character varying NOT NULL, "grade_level" "public"."teaching_request_grade_level_enum" NOT NULL, "number_of_students" integer, "type_of_requesting" "public"."teaching_request_type_of_requesting_enum" NOT NULL, "status" "public"."teaching_request_status_enum" NOT NULL DEFAULT 'PENDING', "reviewed_by" uuid, "reviewed_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_c02f2ec83911112e85e2e489571" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "social_network" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "url" character varying NOT NULL, "color" character varying(7) NOT NULL, "visibility" boolean NOT NULL DEFAULT true, "coming_soon" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_db57ec926ad1d548459daae6491" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "product" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "price" numeric(10,2) NOT NULL, "stock" integer NOT NULL, "image_file_id" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_bebc9158e480b949565b4dc7a82" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "plan_included_item" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2039971371405881258177cf583" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "plan" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "amount" numeric(10,2) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_54a2b686aed3b637654bf7ddbb3" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."multimedia_content_type_enum" AS ENUM('IMAGE', 'VIDEO')`
        );
        await queryRunner.query(
            `CREATE TABLE "multimedia_content" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "file_id" uuid, "youtube_url" character varying, "type" "public"."multimedia_content_type_enum" NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_61058bae8bcd933ef178781260e" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."meeting_notification_type_enum" AS ENUM('REMINDER', 'MANUAL', 'CANCELLATION', 'UPDATE')`
        );
        await queryRunner.query(
            `CREATE TABLE "meeting_notification" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "meeting_id" uuid NOT NULL, "profile_id" uuid, "email" character varying NOT NULL, "type" "public"."meeting_notification_type_enum" NOT NULL, "sent_at" TIMESTAMP NOT NULL, "sent_by" uuid, CONSTRAINT "PK_e39158ca99c65f272af8077a1e1" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "meeting_subscription" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "meeting_id" uuid NOT NULL, "profile_id" uuid, "email" character varying NOT NULL, "notifications_enabled" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2355136bdfb3ccd331f7c22279f" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."meeting_status_enum" AS ENUM('SCHEDULED', 'CANCELLED')`
        );
        await queryRunner.query(
            `CREATE TABLE "meeting" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "date" TIMESTAMP WITH TIME ZONE NOT NULL, "location" character varying NOT NULL, "duration" integer NOT NULL, "max_attendees" integer, "status" "public"."meeting_status_enum" NOT NULL DEFAULT 'SCHEDULED', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_dccaf9e4c0e39067d82ccc7bb83" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."member_type_enum" AS ENUM('STAFF', 'VOLUNTEERS')`
        );
        await queryRunner.query(
            `CREATE TABLE "member" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "public"."member_type_enum" NOT NULL, "name" character varying NOT NULL, "image_file_id" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_97cbbe986ce9d14ca5894fdc072" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "file" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "filename" character varying NOT NULL, "mimetype" character varying NOT NULL, "data" bytea NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_36b46d232307066b3a2c9ea3a1d" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."donation_currency_enum" AS ENUM('ARS', 'USD')`
        );
        await queryRunner.query(
            `CREATE TABLE "donation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "amount" numeric(10,2) NOT NULL, "currency" "public"."donation_currency_enum" NOT NULL, "name" character varying NOT NULL, "email" character varying NOT NULL, "message" text, "profile_id" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_25fb5a541964bc5cfc18fb13a82" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."bibliography_cover_type_enum" AS ENUM('FILE', 'URL')`
        );
        await queryRunner.query(
            `CREATE TYPE "public"."bibliography_currency_enum" AS ENUM('ARS', 'USD')`
        );
        await queryRunner.query(
            `CREATE TABLE "bibliography" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "author" character varying NOT NULL, "description" text, "book_cover_file_id" uuid, "book_cover_url" character varying, "cover_type" "public"."bibliography_cover_type_enum", "link" character varying NOT NULL, "price" numeric(10,2) NOT NULL, "currency" "public"."bibliography_currency_enum" NOT NULL, "isbn" character varying, "year" integer, "pages" integer, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_281de8d1ee09541fe7871aa2c99" PRIMARY KEY ("id"))`
        );
        await queryRunner.query(
            `CREATE TABLE "video_labels" ("video_id" uuid NOT NULL, "video_label_id" uuid NOT NULL, CONSTRAINT "PK_c6e8909d46604c3b3e05662b02e" PRIMARY KEY ("video_id", "video_label_id"))`
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_1bb4614177b51f4a218de81b3f" ON "video_labels" ("video_id") `
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_3ea4c6a86c7daffe01b57b7022" ON "video_labels" ("video_label_id") `
        );
        await queryRunner.query(
            `CREATE TABLE "plan_included_items" ("plan_id" uuid NOT NULL, "plan_included_item_id" uuid NOT NULL, CONSTRAINT "PK_9b7f83e75735cb84959001ebc65" PRIMARY KEY ("plan_id", "plan_included_item_id"))`
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_dc72e0bbb02b51b62c16ccb31a" ON "plan_included_items" ("plan_id") `
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_e244b2717e02f1706704964f38" ON "plan_included_items" ("plan_included_item_id") `
        );
        await queryRunner.query(
            `ALTER TABLE "volunteer" ADD CONSTRAINT "FK_9b57a8beefa402d165d9907ec5e" FOREIGN KEY ("reviewed_by") REFERENCES "profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
        await queryRunner.query(
            `ALTER TABLE "teaching_request" ADD CONSTRAINT "FK_b6bf1d2574893b0343828f2da2f" FOREIGN KEY ("reviewed_by") REFERENCES "profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_notification" ADD CONSTRAINT "FK_58a7fd1c94b3af0ffed927fbc04" FOREIGN KEY ("meeting_id") REFERENCES "meeting"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_notification" ADD CONSTRAINT "FK_91fab55be6d64d5e9192395e26a" FOREIGN KEY ("profile_id") REFERENCES "profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_notification" ADD CONSTRAINT "FK_abfafb67e7f8a3b0beb7dccc353" FOREIGN KEY ("sent_by") REFERENCES "profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_subscription" ADD CONSTRAINT "FK_fac7052a2e4cddfb660d5427709" FOREIGN KEY ("meeting_id") REFERENCES "meeting"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_subscription" ADD CONSTRAINT "FK_3abf0ec180d3ae9eac4033b269f" FOREIGN KEY ("profile_id") REFERENCES "profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
        await queryRunner.query(
            `ALTER TABLE "donation" ADD CONSTRAINT "FK_a56de7c67e4cf299adf75a9b855" FOREIGN KEY ("profile_id") REFERENCES "profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
        );
        await queryRunner.query(
            `ALTER TABLE "video_labels" ADD CONSTRAINT "FK_1bb4614177b51f4a218de81b3fa" FOREIGN KEY ("video_id") REFERENCES "video"("id") ON DELETE CASCADE ON UPDATE CASCADE`
        );
        await queryRunner.query(
            `ALTER TABLE "video_labels" ADD CONSTRAINT "FK_3ea4c6a86c7daffe01b57b7022c" FOREIGN KEY ("video_label_id") REFERENCES "video_label"("id") ON DELETE CASCADE ON UPDATE CASCADE`
        );
        await queryRunner.query(
            `ALTER TABLE "plan_included_items" ADD CONSTRAINT "FK_dc72e0bbb02b51b62c16ccb31ad" FOREIGN KEY ("plan_id") REFERENCES "plan"("id") ON DELETE CASCADE ON UPDATE CASCADE`
        );
        await queryRunner.query(
            `ALTER TABLE "plan_included_items" ADD CONSTRAINT "FK_e244b2717e02f1706704964f38c" FOREIGN KEY ("plan_included_item_id") REFERENCES "plan_included_item"("id") ON DELETE CASCADE ON UPDATE CASCADE`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "plan_included_items" DROP CONSTRAINT "FK_e244b2717e02f1706704964f38c"`
        );
        await queryRunner.query(
            `ALTER TABLE "plan_included_items" DROP CONSTRAINT "FK_dc72e0bbb02b51b62c16ccb31ad"`
        );
        await queryRunner.query(
            `ALTER TABLE "video_labels" DROP CONSTRAINT "FK_3ea4c6a86c7daffe01b57b7022c"`
        );
        await queryRunner.query(
            `ALTER TABLE "video_labels" DROP CONSTRAINT "FK_1bb4614177b51f4a218de81b3fa"`
        );
        await queryRunner.query(
            `ALTER TABLE "donation" DROP CONSTRAINT "FK_a56de7c67e4cf299adf75a9b855"`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_subscription" DROP CONSTRAINT "FK_3abf0ec180d3ae9eac4033b269f"`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_subscription" DROP CONSTRAINT "FK_fac7052a2e4cddfb660d5427709"`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_notification" DROP CONSTRAINT "FK_abfafb67e7f8a3b0beb7dccc353"`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_notification" DROP CONSTRAINT "FK_91fab55be6d64d5e9192395e26a"`
        );
        await queryRunner.query(
            `ALTER TABLE "meeting_notification" DROP CONSTRAINT "FK_58a7fd1c94b3af0ffed927fbc04"`
        );
        await queryRunner.query(
            `ALTER TABLE "teaching_request" DROP CONSTRAINT "FK_b6bf1d2574893b0343828f2da2f"`
        );
        await queryRunner.query(
            `ALTER TABLE "volunteer" DROP CONSTRAINT "FK_9b57a8beefa402d165d9907ec5e"`
        );
        await queryRunner.query(`DROP INDEX "public"."IDX_e244b2717e02f1706704964f38"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dc72e0bbb02b51b62c16ccb31a"`);
        await queryRunner.query(`DROP TABLE "plan_included_items"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3ea4c6a86c7daffe01b57b7022"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1bb4614177b51f4a218de81b3f"`);
        await queryRunner.query(`DROP TABLE "video_labels"`);
        await queryRunner.query(`DROP TABLE "bibliography"`);
        await queryRunner.query(`DROP TYPE "public"."bibliography_currency_enum"`);
        await queryRunner.query(`DROP TYPE "public"."bibliography_cover_type_enum"`);
        await queryRunner.query(`DROP TABLE "donation"`);
        await queryRunner.query(`DROP TYPE "public"."donation_currency_enum"`);
        await queryRunner.query(`DROP TABLE "file"`);
        await queryRunner.query(`DROP TABLE "member"`);
        await queryRunner.query(`DROP TYPE "public"."member_type_enum"`);
        await queryRunner.query(`DROP TABLE "meeting"`);
        await queryRunner.query(`DROP TYPE "public"."meeting_status_enum"`);
        await queryRunner.query(`DROP TABLE "meeting_subscription"`);
        await queryRunner.query(`DROP TABLE "meeting_notification"`);
        await queryRunner.query(`DROP TYPE "public"."meeting_notification_type_enum"`);
        await queryRunner.query(`DROP TABLE "multimedia_content"`);
        await queryRunner.query(`DROP TYPE "public"."multimedia_content_type_enum"`);
        await queryRunner.query(`DROP TABLE "plan"`);
        await queryRunner.query(`DROP TABLE "plan_included_item"`);
        await queryRunner.query(`DROP TABLE "product"`);
        await queryRunner.query(`DROP TABLE "social_network"`);
        await queryRunner.query(`DROP TABLE "teaching_request"`);
        await queryRunner.query(`DROP TYPE "public"."teaching_request_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."teaching_request_type_of_requesting_enum"`);
        await queryRunner.query(`DROP TYPE "public"."teaching_request_grade_level_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_74174990e3c92b6ffcda321bb7"`);
        await queryRunner.query(`DROP TABLE "translation"`);
        await queryRunner.query(`DROP TYPE "public"."translation_key_enum"`);
        await queryRunner.query(`DROP TYPE "public"."translation_language_code_enum"`);
        await queryRunner.query(`DROP TYPE "public"."translation_entity_type_enum"`);
        await queryRunner.query(`DROP TABLE "video"`);
        await queryRunner.query(`DROP TABLE "video_label"`);
        await queryRunner.query(`DROP TABLE "volunteer"`);
        await queryRunner.query(`DROP TYPE "public"."volunteer_status_enum"`);
    }
}
