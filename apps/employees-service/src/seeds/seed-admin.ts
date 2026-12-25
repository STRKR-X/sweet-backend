import dataSource from '../data-source';
import { Employee } from '../employees/entities/employee.entity';
import { hashPassword } from '../employees/password.util';
import { normalizePhone, PHONE_PATTERN } from '../employees/phone.util';

const MIN_PASSWORD_LENGTH = 8;

// Creates the hidden system administrator, or syncs its credentials with .env.
async function seedAdmin() {
  const phone = normalizePhone(process.env.ADMIN_PHONE ?? '');
  const password = process.env.ADMIN_PASSWORD;
  if (!PHONE_PATTERN.test(phone)) {
    throw new Error('ADMIN_PHONE is required, e.g. +996555123456');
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
    const phoneOwner = await repository.findOneBy({ phone });
    if (phoneOwner && phoneOwner.id !== systemUser?.id) {
      throw new Error(`Phone ${phone} is already used by a regular employee`);
    }

    await repository.save({
      ...(systemUser ?? { fullName: 'System Administrator' }),
      phone,
      role: 'ADMIN',
      passwordHash: hashPassword(password),
      isSystem: true,
    });
    console.log(
      `System administrator ${phone} ${systemUser ? 'updated' : 'created'}`,
    );
  } finally {
    await dataSource.destroy();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
