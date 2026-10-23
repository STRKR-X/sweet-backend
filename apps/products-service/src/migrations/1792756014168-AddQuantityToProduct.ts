import { MigrationInterface, QueryRunner } from "typeorm";

export class AddQuantityToProduct1792756014168 implements MigrationInterface {
    name = 'AddQuantityToProduct1792756014168'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`products\` ADD \`quantity\` decimal(12,3) NOT NULL DEFAULT '0.000'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`products\` DROP COLUMN \`quantity\``);
    }

}
