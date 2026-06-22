import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1782145450105 implements MigrationInterface {
    name = 'Init1782145450105'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."categories_kind_enum" AS ENUM('INCOME', 'EXPENSE')`);
        await queryRunner.query(`CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "kind" "public"."categories_kind_enum" NOT NULL, "color" text, "archived" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."transactions_type_enum" AS ENUM('INCOME', 'EXPENSE', 'TRANSFER')`);
        await queryRunner.query(`CREATE TABLE "transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "public"."transactions_type_enum" NOT NULL, "amount" bigint NOT NULL, "date" date NOT NULL, "description" text, "category_id" uuid, "account_id" uuid NOT NULL, "counter_account_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_d4f0e69e8ecd925fd91a8a0c79" CHECK (
  (type IN ('INCOME','EXPENSE') AND category_id IS NOT NULL AND counter_account_id IS NULL)
  OR
  (type = 'TRANSFER' AND category_id IS NULL AND counter_account_id IS NOT NULL
     AND counter_account_id <> account_id)
), CONSTRAINT "CHK_2d02b86dd225e10f5c8369ce28" CHECK (amount > 0), CONSTRAINT "PK_a219afd8dd77ed80f5a862f1db9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d66471a99dd3836e1528d39a1e" ON "transactions" ("date") `);
        await queryRunner.query(`CREATE INDEX "IDX_c9e41213ca42d50132ed7ab2b0" ON "transactions" ("category_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_49c0d6e8ba4bfb5582000d851f" ON "transactions" ("account_id") `);
        await queryRunner.query(`CREATE TYPE "public"."accounts_type_enum" AS ENUM('CHECKING', 'SAVINGS', 'INVESTMENT', 'CASH')`);
        await queryRunner.query(`CREATE TABLE "accounts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "type" "public"."accounts_type_enum" NOT NULL, "opening_balance" bigint NOT NULL DEFAULT '0', "currency" character(3) NOT NULL DEFAULT 'EUR', "archived" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5a7a02c20412299d198e097a8fe" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."recurring_transactions_type_enum" AS ENUM('INCOME', 'EXPENSE', 'TRANSFER')`);
        await queryRunner.query(`CREATE TABLE "recurring_transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "public"."recurring_transactions_type_enum" NOT NULL, "amount" bigint NOT NULL, "day_of_month" integer NOT NULL, "description" text, "category_id" uuid, "account_id" uuid NOT NULL, "counter_account_id" uuid, "start_date" date, "end_date" date, "active" boolean NOT NULL DEFAULT true, "last_generated_month" character varying(7), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6485db3243762a54992dc0ce3b7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "budgets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "category_id" uuid NOT NULL, "amount" bigint NOT NULL, CONSTRAINT "UQ_4bb589bf6db49e8c1fd6af05f49" UNIQUE ("category_id"), CONSTRAINT "PK_9c8a51748f82387644b773da482" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "FK_c9e41213ca42d50132ed7ab2b0f" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "FK_49c0d6e8ba4bfb5582000d851f0" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "FK_e36c0c1372d402ba062178b7dfa" FOREIGN KEY ("counter_account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "budgets" ADD CONSTRAINT "FK_4bb589bf6db49e8c1fd6af05f49" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "FK_4bb589bf6db49e8c1fd6af05f49"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_e36c0c1372d402ba062178b7dfa"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_49c0d6e8ba4bfb5582000d851f0"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_c9e41213ca42d50132ed7ab2b0f"`);
        await queryRunner.query(`DROP TABLE "budgets"`);
        await queryRunner.query(`DROP TABLE "recurring_transactions"`);
        await queryRunner.query(`DROP TYPE "public"."recurring_transactions_type_enum"`);
        await queryRunner.query(`DROP TABLE "accounts"`);
        await queryRunner.query(`DROP TYPE "public"."accounts_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_49c0d6e8ba4bfb5582000d851f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c9e41213ca42d50132ed7ab2b0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d66471a99dd3836e1528d39a1e"`);
        await queryRunner.query(`DROP TABLE "transactions"`);
        await queryRunner.query(`DROP TYPE "public"."transactions_type_enum"`);
        await queryRunner.query(`DROP TABLE "categories"`);
        await queryRunner.query(`DROP TYPE "public"."categories_kind_enum"`);
    }

}
