import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSaleReturns1793450000000 implements MigrationInterface {
  name = 'CreateSaleReturns1793450000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE `sale_returns` (`id` int NOT NULL AUTO_INCREMENT, `saleId` int NOT NULL, `totalAmount` decimal(12,2) NOT NULL, `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    );
    await queryRunner.query(
      'CREATE TABLE `sale_return_items` (`id` int NOT NULL AUTO_INCREMENT, `saleReturnId` int NOT NULL, `productId` int NOT NULL, `productName` varchar(150) NOT NULL, `quantity` decimal(12,3) NOT NULL, `unitPrice` decimal(12,2) NOT NULL, `lineTotal` decimal(12,2) NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB',
    );
    await queryRunner.query(
      'ALTER TABLE `sale_returns` ADD CONSTRAINT `FK_sale_returns_sale` FOREIGN KEY (`saleId`) REFERENCES `sales`(`id`) ON DELETE CASCADE',
    );
    await queryRunner.query(
      'ALTER TABLE `sale_return_items` ADD CONSTRAINT `FK_sale_return_items_return` FOREIGN KEY (`saleReturnId`) REFERENCES `sale_returns`(`id`) ON DELETE CASCADE',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `sale_return_items` DROP FOREIGN KEY `FK_sale_return_items_return`',
    );
    await queryRunner.query(
      'ALTER TABLE `sale_returns` DROP FOREIGN KEY `FK_sale_returns_sale`',
    );
    await queryRunner.query('DROP TABLE `sale_return_items`');
    await queryRunner.query('DROP TABLE `sale_returns`');
  }
}
