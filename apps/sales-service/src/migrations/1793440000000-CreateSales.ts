import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSales1793440000000 implements MigrationInterface {
  name = 'CreateSales1793440000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `sales` (`id` int NOT NULL AUTO_INCREMENT, `clientType` varchar(16) NOT NULL, `clientId` int NULL, `clientName` varchar(150) NOT NULL, `clientPhone` varchar(20) NULL, `paymentStatus` varchar(20) NOT NULL, `totalAmount` decimal(12,2) NOT NULL, `paidAmount` decimal(12,2) NOT NULL DEFAULT '0.00', `dueAmount` decimal(12,2) NOT NULL DEFAULT '0.00', `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (`id`)) ENGINE=InnoDB",
    );
    await queryRunner.query(
      'CREATE TABLE `sale_items` (`id` int NOT NULL AUTO_INCREMENT, `saleId` int NOT NULL, `productId` int NOT NULL, `productName` varchar(150) NOT NULL, `quantity` decimal(12,3) NOT NULL, `unitPrice` decimal(12,2) NOT NULL, `lineTotal` decimal(12,2) NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB',
    );
    await queryRunner.query(
      'ALTER TABLE `sale_items` ADD CONSTRAINT `FK_sale_items_sale` FOREIGN KEY (`saleId`) REFERENCES `sales`(`id`) ON DELETE CASCADE',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `sale_items` DROP FOREIGN KEY `FK_sale_items_sale`',
    );
    await queryRunner.query('DROP TABLE `sale_items`');
    await queryRunner.query('DROP TABLE `sales`');
  }
}
