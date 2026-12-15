import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProductBarcode1793790000000 implements MigrationInterface {
  name = 'AddProductBarcode1793790000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `products` ADD `barcode` varchar(64) NULL',
    );
    await queryRunner.query(
      'ALTER TABLE `products` ADD UNIQUE INDEX `UQ_products_barcode` (`barcode`)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `products` DROP INDEX `UQ_products_barcode`',
    );
    await queryRunner.query('ALTER TABLE `products` DROP COLUMN `barcode`');
  }
}
