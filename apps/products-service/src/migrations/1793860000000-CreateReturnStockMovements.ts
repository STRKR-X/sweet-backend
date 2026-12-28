import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReturnStockMovements1793860000000 implements MigrationInterface {
  name = 'CreateReturnStockMovements1793860000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE `return_stock_movements` (`id` int NOT NULL AUTO_INCREMENT, `productId` int NOT NULL, `productName` varchar(150) NOT NULL, `type` varchar(16) NOT NULL, `quantity` decimal(12,3) NOT NULL, `note` varchar(255) NULL, `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX `IDX_return_stock_movements_product` (`productId`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `return_stock_movements`');
  }
}
