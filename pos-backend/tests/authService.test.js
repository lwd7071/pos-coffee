import { beforeEach, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcrypt';
import prisma from '../src/config/prisma.js';
import { register } from '../src/services/authService.js';

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn(),
    compare: vi.fn(),
  },
}));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    role: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

describe('authService.register', () => {
  const registration = {
    name: 'Khách hàng',
    email: 'customer@example.com',
    password: 'Secret123!',
    phone: '0901234567',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue(null);
    bcrypt.hash.mockResolvedValue('hashed-password');
  });

  it('always assigns the existing USER role and omits passwordHash from the response', async () => {
    prisma.role.findUnique.mockResolvedValue({ id: 3, name: 'USER' });
    prisma.user.create.mockResolvedValue({
      id: 1,
      ...registration,
      passwordHash: 'hashed-password',
      roles: [{ role: { id: 3, name: 'USER' } }],
    });

    const result = await register(registration);

    expect(prisma.role.findUnique).toHaveBeenCalledWith({
      where: { name: 'USER' },
    });
    expect(prisma.role.upsert).not.toHaveBeenCalled();
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          roles: { create: { roleId: 3 } },
        }),
      }),
    );
    expect(result.roles).toEqual(['USER']);
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('creates only the USER role when roles have not been seeded', async () => {
    prisma.role.findUnique.mockResolvedValue(null);
    prisma.role.upsert.mockResolvedValue({ id: 3, name: 'USER' });
    prisma.user.create.mockResolvedValue({
      id: 1,
      ...registration,
      passwordHash: 'hashed-password',
      roles: [{ role: { id: 3, name: 'USER' } }],
    });

    await register(registration);

    expect(prisma.role.upsert).toHaveBeenCalledWith({
      where: { name: 'USER' },
      update: {},
      create: {
        name: 'USER',
        description: 'Khách hàng mua hàng trực tuyến',
      },
    });
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          roles: { create: { roleId: 3 } },
        }),
      }),
    );
  });

  it('rejects an email that is already registered', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 9, email: registration.email });

    await expect(register(registration)).rejects.toMatchObject({
      status: 400,
      message: 'Email đã được sử dụng.',
    });

    expect(bcrypt.hash).not.toHaveBeenCalled();
    expect(prisma.role.findUnique).not.toHaveBeenCalled();
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});
