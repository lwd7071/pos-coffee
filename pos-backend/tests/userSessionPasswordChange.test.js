import { describe, expect, it, vi } from 'vitest';

const passwordState = vi.hoisted(() => ({
  updatedData: null,
  user: {
    id: 4343,
    name: 'Password User',
    email: 'password@example.com',
    phone: null,
    passwordHash: 'old-hash',
    status: 'ACTIVE',
    deletedAt: null,
    roles: [{ role: { name: 'USER' } }],
  },
}));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findFirst: vi.fn(async () => ({ ...passwordState.user })),
      findUnique: vi.fn(),
      update: vi.fn(async ({ data }) => {
        passwordState.updatedData = data;
        passwordState.user = { ...passwordState.user, ...data };
        return { ...passwordState.user };
      }),
    },
  },
}));

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn(async () => 'new-hash'),
  },
}));

import { getAuthSessionModule } from '../src/modules/authSession/runtime.js';
import { updateUser } from '../src/services/userService.js';

describe('Password change session revocation', () => {
  it('hashes the new password and revokes every existing refresh session', async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase-7-test-secret';
    const sessions = getAuthSessionModule();
    const issued = await sessions.issue(passwordState.user.id);

    await updateUser(passwordState.user.id, { password: 'new-secret' });

    expect(passwordState.updatedData).toMatchObject({ passwordHash: 'new-hash' });
    await expect(sessions.rotate(issued.refreshToken)).rejects.toMatchObject({
      status: 401,
    });
  });
});
