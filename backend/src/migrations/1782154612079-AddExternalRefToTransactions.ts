import { MigrationInterface, QueryRunner } from "typeorm";

export class AddExternalRefToTransactions1782154612079 implements MigrationInterface {
    name = 'AddExternalRefToTransactions1782154612079'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "transactions" ADD "external_ref" character varying(64)`);
        await queryRunner.query(`CREATE INDEX "IDX_c412984d3e4ef4cd92522d69d3" ON "transactions" ("external_ref") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_c412984d3e4ef4cd92522d69d3"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "external_ref"`);
    }

}
