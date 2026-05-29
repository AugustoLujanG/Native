import { MigrationInterface, QueryRunner } from "typeorm";

export class RenameTwitterToX1779500000000 implements MigrationInterface {
    name = "RenameTwitterToX1779500000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `UPDATE "social_network"
             SET "name" = 'X', "url" = 'https://x.com/', "color" = '#000000'
             WHERE "name" = 'Twitter'`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `UPDATE "social_network"
             SET "name" = 'Twitter', "url" = 'https://twitter.com/', "color" = '#1DA1F2'
             WHERE "name" = 'X'`
        );
    }
}
