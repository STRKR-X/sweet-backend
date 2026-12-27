import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSaleReturnRefundedAmount1793850000000 implements MigrationInterface {
  name = 'AddSaleReturnRefundedAmount1793850000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE `sale_returns` ADD `refundedAmount` decimal(12,2) NOT NULL DEFAULT '0.00'",
    );
    await queryRunner.query(
      'UPDATE `sale_returns` SET `refundedAmount` = `totalAmount`',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `sale_returns` DROP COLUMN `refundedAmount`',
    );
  }
}
