import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProductImage1793700000000 implements MigrationInterface {
  name = 'AddProductImage1793700000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `products` ADD `imageUrl` varchar(255) NULL',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `products` DROP COLUMN `imageUrl`');
  }
}
