import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateFinanceEntries1793350000000 implements MigrationInterface {
  name = "CreateFinanceEntries1793350000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `finance_entries` (`id` int NOT NULL AUTO_INCREMENT, `clientId` int NOT NULL, `direction` varchar(32) NOT NULL, `amount` decimal(12,2) NOT NULL, `note` text NULL, `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (`id`)) ENGINE=InnoDB",
    );
    await queryRunner.query(
      "CREATE INDEX `IDX_finance_entries_clientId` ON `finance_entries` (`clientId`)",
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "DROP INDEX `IDX_finance_entries_clientId` ON `finance_entries`",
    );
    await queryRunner.query("DROP TABLE `finance_entries`");
  }
}
