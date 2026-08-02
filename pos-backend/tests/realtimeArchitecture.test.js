import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';

const read = relativePath => readFile(
  new URL(relativePath, import.meta.url),
  'utf8'
);

describe('Realtime module architecture', () => {
  it('keeps Socket.IO details behind the realtime delivery Interface', async () => {
    const [orderIntake, tableService] = await Promise.all([
      read('../src/services/orderIntake.js'),
      read('../src/services/tableService.js'),
    ]);

    for (const source of [orderIntake, tableService]) {
      expect(source).not.toContain("from '../config/socket.js'");
      expect(source).not.toMatch(/\bio\.emit\(/);
      expect(source).toContain('getRealtimeDelivery');
    }
  });

  it('uses the same access policy Module for HTTP and Socket.IO', async () => {
    const [httpAuth, roleAuth, socketConfig] = await Promise.all([
      read('../src/middlewares/authMiddleware.js'),
      read('../src/middlewares/roleMiddleware.js'),
      read('../src/config/socket.js'),
    ]);

    expect(httpAuth).toContain('getAccessPolicy');
    expect(roleAuth).toContain('getAccessPolicy');
    expect(socketConfig).toContain('getAccessPolicy');
  });
});
