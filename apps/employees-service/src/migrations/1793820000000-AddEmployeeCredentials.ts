import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEmployeeCredentials1793820000000 implements MigrationInterface {
  name = 'AddEmployeeCredentials1793820000000';
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `employees` ADD `username` varchar(64) NULL');
    await queryRunner.query('ALTER TABLE `employees` ADD `passwordHash` varchar(255) NULL');
    await queryRunner.query('ALTER TABLE `employees` ADD UNIQUE INDEX `UQ_employees_username` (`username`)');
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `employees` DROP INDEX `UQ_employees_username`');
    await queryRunner.query('ALTER TABLE `employees` DROP COLUMN `passwordHash`');
    await queryRunner.query('ALTER TABLE `employees` DROP COLUMN `username`');
  }
}
