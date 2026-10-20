import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateProductPriceHistory1792385819129 implements MigrationInterface {
    name = 'CreateProductPriceHistory1792385819129'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`product_price_history\` (\`id\` int NOT NULL AUTO_INCREMENT, \`productId\` int NOT NULL, \`oldPrice\` decimal(12,2) NOT NULL, \`newPrice\` decimal(12,2) NOT NULL, \`changedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE \`product_price_history\``);
    }

}
