import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEmployees1793800000000 implements MigrationInterface {
  name = 'CreateEmployees1793800000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TABLE `employees` (`id` int NOT NULL AUTO_INCREMENT, `fullName` varchar(150) NOT NULL, `role` varchar(100) NOT NULL, `phone` varchar(20) NULL, `imageUrl` varchar(255) NULL, `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `employees`');
  }
}
