import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as tableService from '../src/services/tableService.js';
import prisma from '../src/config/prisma.js';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    table: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
    },
    order: {
      count: vi.fn(),
    }
  }
}));

describe('tableService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getTables', () => {
    it('should return all tables ordered by id', async () => {
      const mockTables = [{ id: 1, tableName: 'Bàn 1', status: 'AVAILABLE' }];
      prisma.table.findMany.mockResolvedValue(mockTables);

      const result = await tableService.getTables();
      expect(result).toEqual(mockTables);
      expect(prisma.table.findMany).toHaveBeenCalledWith({
        orderBy: { id: 'asc' }
      });
    });
  });

  describe('createTable', () => {
    it('should create table successfully if name is unique', async () => {
      prisma.table.findFirst.mockResolvedValue(null);
      const mockCreatedTable = { id: 1, tableName: 'Bàn 1', status: 'AVAILABLE' };
      prisma.table.create.mockResolvedValue(mockCreatedTable);

      const result = await tableService.createTable({ tableName: 'Bàn 1' });
      expect(result).toEqual(mockCreatedTable);
      expect(prisma.table.create).toHaveBeenCalledWith({
        data: { tableName: 'Bàn 1', zone: 'Khu vực chính', capacity: 4, status: 'AVAILABLE' }
      });
    });

    it('should throw 409 error if table name already exists', async () => {
      prisma.table.findFirst.mockResolvedValue({ id: 1, tableName: 'Bàn 1' });

      await expect(tableService.createTable({ tableName: 'Bàn 1' }))
        .rejects.toMatchObject({ status: 409, message: 'Bàn ăn với tên "Bàn 1" đã tồn tại.' });
    });
  });

  describe('updateTable', () => {
    it('should update table info successfully', async () => {
      prisma.table.findUnique.mockResolvedValue({ id: 1, tableName: 'Bàn 1', status: 'AVAILABLE' });
      prisma.table.findFirst.mockResolvedValue(null);
      prisma.table.update.mockResolvedValue({ id: 1, tableName: 'Bàn 2', status: 'OCCUPIED' });

      const result = await tableService.updateTable(1, { tableName: 'Bàn 2', status: 'OCCUPIED' });
      expect(result).toEqual({ id: 1, tableName: 'Bàn 2', status: 'OCCUPIED' });
    });

    it('should throw 404 if table does not exist', async () => {
      prisma.table.findUnique.mockResolvedValue(null);

      await expect(tableService.updateTable(999, { tableName: 'Bàn 2' }))
        .rejects.toMatchObject({ status: 404, message: 'Bàn ăn không tồn tại.' });
    });
  });

  describe('deleteTable', () => {
    it('should delete table successfully if it is available and has no active orders', async () => {
      prisma.table.findUnique.mockResolvedValue({ id: 1, tableName: 'Bàn 1', status: 'AVAILABLE' });
      prisma.order.count.mockResolvedValue(0);
      prisma.table.deleteMany.mockResolvedValue({ count: 1 });

      const result = await tableService.deleteTable(1);
      expect(result).toEqual({ id: 1, message: 'Xóa bàn ăn thành công.' });
    });

    it('should throw 400 if table is OCCUPIED', async () => {
      prisma.table.findUnique.mockResolvedValue({ id: 1, tableName: 'Bàn 1', status: 'OCCUPIED' });

      await expect(tableService.deleteTable(1))
        .rejects.toMatchObject({ status: 400, message: 'Không thể xóa bàn ăn đang có khách (OCCUPIED).' });
    });

    it('should throw 409 if atomic delete detects an active order or concurrent change', async () => {
      prisma.table.findUnique.mockResolvedValue({ id: 1, tableName: 'Bàn 1', status: 'AVAILABLE' });
      prisma.table.deleteMany.mockResolvedValue({ count: 0 });

      await expect(tableService.deleteTable(1))
        .rejects.toMatchObject({
          status: 409,
          message: 'Không thể xóa bàn vì vẫn còn đơn hàng đang hoạt động hoặc dữ liệu vừa thay đổi.'
        });
    });
  });
});
