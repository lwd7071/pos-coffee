import { describe, expect, it, vi } from 'vitest';

const userState = vi.hoisted(() => ({
  user: {
    id: 4242,
    name: 'Locked User',
    email: 'locked@example.com',
    phone: null,
    passwordHash: 'hash',
    status: 'ACTIVE',
    deletedAt: null,
    roles: [{ role: { name: 'USER' } }],
  },
}));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findFirst: vi.fn(async () => ({ ...userState.user })),
      findUnique: vi.fn(),
      update: vi.fn(async ({ data }) => {
        userState.user = { ...userState.user, ...data };
        return { ...userState.user };
      }),
    },
  },
}));

import { getAuthSessionModule } from '../src/modules/authSession/runtime.js';
import { updateUser } from '../src/services/userService.js';

describe('User account session revocation', () => {
  it('revokes every refresh session when an account is locked', async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase-7-test-secret';
    const sessions = getAuthSessionModule();
    const issued = await sessions.issue(userState.user.id);

    await updateUser(userState.user.id, { status: 'INACTIVE' });

    await expect(sessions.rotate(issued.refreshToken)).rejects.toMatchObject({
      status: 401,
    });
  });
});
