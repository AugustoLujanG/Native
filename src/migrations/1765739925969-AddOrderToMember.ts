import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOrderToMember1765739925969 implements MigrationInterface {
    name = "AddOrderToMember1765739925969";

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Paso 1: Agregar columna como nullable temporalmente
        await queryRunner.query(`ALTER TABLE "member" ADD "order" integer`);

        // Paso 2: Asignar valores únicos secuenciales a registros existentes
        // Usar ROW_NUMBER() para generar valores únicos basados en created_at
        await queryRunner.query(`
            UPDATE "member" 
            SET "order" = subquery.row_num
            FROM (
                SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) as row_num
                FROM "member"
            ) AS subquery
            WHERE "member".id = subquery.id
        `);

        // Paso 3: Hacer la columna NOT NULL
        await queryRunner.query(`ALTER TABLE "member" ALTER COLUMN "order" SET NOT NULL`);

        // Paso 4: Agregar constraint UNIQUE
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_member_order" ON "member" ("order")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "UQ_member_order"`);
        await queryRunner.query(`ALTER TABLE "member" DROP COLUMN "order"`);
    }
}
