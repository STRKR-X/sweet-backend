import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProductReturnQuantity1793810000000 implements MigrationInterface {
  name = 'AddProductReturnQuantity1793810000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE `products` ADD `returnQuantity` decimal(12,3) NOT NULL DEFAULT '0.000'",
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `products` DROP COLUMN `returnQuantity`');
  }
}
