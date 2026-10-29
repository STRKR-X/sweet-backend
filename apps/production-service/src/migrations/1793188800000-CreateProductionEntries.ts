import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductionEntries1793188800000 implements MigrationInterface {
  name = 'CreateProductionEntries1793188800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE `production_entries` (`id` int NOT NULL AUTO_INCREMENT, `productId` int NOT NULL, `quantity` decimal(12,3) NOT NULL, `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    );
    await queryRunner.query(
      'CREATE INDEX `IDX_production_entries_productId` ON `production_entries` (`productId`)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX `IDX_production_entries_productId` ON `production_entries`',
    );
    await queryRunner.query('DROP TABLE `production_entries`');
  }
}
