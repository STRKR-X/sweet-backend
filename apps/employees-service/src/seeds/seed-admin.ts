import dataSource from '../data-source';
import { Employee } from '../employees/entities/employee.entity';
import { hashPassword } from '../employees/password.util';

const MIN_PASSWORD_LENGTH = 8;

// Creates the hidden system administrator, or syncs its credentials with .env.
async function seedAdmin() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || username.length > 64) {
    throw new Error('ADMIN_USERNAME is required (up to 64 characters)');
  }
  if (
    !password ||
    password.length < MIN_PASSWORD_LENGTH ||
    password.length > 128
  ) {
    throw new Error(
      `ADMIN_PASSWORD is required (${MIN_PASSWORD_LENGTH}-128 characters)`,
    );
  }

  await dataSource.initialize();
  try {
    const repository = dataSource.getRepository(Employee);
    const systemUser = await repository.findOneBy({ isSystem: true });
    const usernameOwner = await repository.findOneBy({ username });
    if (usernameOwner && usernameOwner.id !== systemUser?.id) {
      throw new Error(
        `Username "${username}" is already used by a regular employee`,
      );
    }

    await repository.save({
      ...(systemUser ?? { fullName: 'System Administrator' }),
      username,
      role: 'ADMIN',
      passwordHash: hashPassword(password),
      isSystem: true,
    });
    console.log(
      `System administrator "${username}" ${systemUser ? 'updated' : 'created'}`,
    );
  } finally {
    await dataSource.destroy();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
