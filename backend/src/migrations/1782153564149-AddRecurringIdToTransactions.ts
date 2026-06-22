import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRecurringIdToTransactions1782153564149 implements MigrationInterface {
    name = 'AddRecurringIdToTransactions1782153564149'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "transactions" ADD "recurring_id" uuid`);
        await queryRunner.query(`CREATE INDEX "IDX_7d5baadf5ce9ee8543002ff80a" ON "transactions" ("recurring_id") `);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "FK_7d5baadf5ce9ee8543002ff80af" FOREIGN KEY ("recurring_id") REFERENCES "recurring_transactions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_7d5baadf5ce9ee8543002ff80af"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7d5baadf5ce9ee8543002ff80a"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "recurring_id"`);
    }

}
