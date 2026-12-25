import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEmployeePhoneUnique1793840000000 implements MigrationInterface {
  name = 'AddEmployeePhoneUnique1793840000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `employees` ADD UNIQUE INDEX `UQ_employees_phone` (`phone`)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `employees` DROP INDEX `UQ_employees_phone`',
    );
  }
}
