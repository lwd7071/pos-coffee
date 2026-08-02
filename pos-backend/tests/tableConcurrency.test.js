import { beforeEach, describe, expect, it, vi } from 'vitest';

const tableRace = vi.hoisted(() => ({
  state: null,
  reset() {
    this.state = {
      table: { id: 12, tableName: 'Table race', status: 'AVAILABLE' },
    };
  },
}));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    table: {
      findUnique: vi.fn(async () =>
        tableRace.state.table ? { ...tableRace.state.table } : null
      ),
      update: vi.fn(async ({ data }) => {
        if (!tableRace.state.table) throw new Error('table deleted');
        tableRace.state.table = { ...tableRace.state.table, ...data };
        return { ...tableRace.state.table };
      }),
      updateMany: vi.fn(async ({ where, data }) => {
        const table = tableRace.state.table;
        if (!table || table.id !== where.id || table.status !== where.status) {
          return { count: 0 };
        }
        tableRace.state.table = { ...table, ...data };
        return { count: 1 };
      }),
      delete: vi.fn(async () => {
        const deleted = tableRace.state.table;
        tableRace.state.table = null;
        return deleted;
      }),
      deleteMany: vi.fn(async ({ where }) => {
        const table = tableRace.state.table;
        if (!table || table.id !== where.id || table.status !== where.status) {
          return { count: 0 };
        }
        tableRace.state.table = null;
        return { count: 1 };
      }),
    },
    order: {
      count: vi.fn(async () => 0),
    },
  },
}));

import { deleteTable, updateTableStatus } from '../src/services/tableService.js';

describe('Table mutation concurrency', () => {
  beforeEach(() => {
    tableRace.reset();
  });

  it('allows exactly one winner between deleting and occupying an AVAILABLE Table', async () => {
    const attempts = await Promise.allSettled([
      deleteTable(12),
      updateTableStatus(12, 'OCCUPIED'),
    ]);

    expect(attempts.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    expect(
      tableRace.state.table === null ||
        tableRace.state.table.status === 'OCCUPIED'
    ).toBe(true);
  });
});
