import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEmployeeIsSystem1793830000000 implements MigrationInterface {
  name = 'AddEmployeeIsSystem1793830000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `employees` ADD `isSystem` tinyint(1) NOT NULL DEFAULT 0',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `employees` DROP COLUMN `isSystem`');
  }
}
