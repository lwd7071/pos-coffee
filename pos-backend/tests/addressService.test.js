import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as addressService from '../src/services/addressService.js';
import prisma from '../src/config/prisma.js';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    $transaction: vi.fn(async (callback) => {
      return callback({
        address: {
          updateMany: vi.fn(),
          create: vi.fn(async (args) => args.data),
          update: vi.fn(async (args) => args.data),
        }
      });
    }),
    address: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      delete: vi.fn(),
    }
  }
}));

describe('addressService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAddresses', () => {
    it('should query addresses by userId and order by default', async () => {
      prisma.address.findMany.mockResolvedValue([]);
      await addressService.getAddresses(1);
      expect(prisma.address.findMany).toHaveBeenCalledWith({
        where: { userId: 1 },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
      });
    });
  });

  describe('createAddress', () => {
    it('should set first address as default automatically', async () => {
      prisma.address.count.mockResolvedValue(0); // No addresses yet

      const data = {
        receiverName: 'John',
        receiverPhone: '0987654321',
        province: 'Hanoi',
        district: 'Cau Giay',
        ward: 'Dich Vong',
        addressDetail: '123 Street',
        isDefault: false // Passed false but should be true
      };

      const result = await addressService.createAddress(1, data);
      expect(result.isDefault).toBe(true);
    });

    it('should use transaction and set others to false if creating default', async () => {
      prisma.address.count.mockResolvedValue(1);

      const data = {
        receiverName: 'John',
        receiverPhone: '0987654321',
        province: 'Hanoi',
        district: 'Cau Giay',
        ward: 'Dich Vong',
        addressDetail: '123 Street',
        isDefault: true
      };

      const result = await addressService.createAddress(1, data);
      expect(result.isDefault).toBe(true);
      expect(prisma.$transaction).toHaveBeenCalled();
    });
  });

  describe('deleteAddress', () => {
    it('should allow deletion of non-default address', async () => {
      prisma.address.findFirst.mockResolvedValue({ id: 1, userId: 1, isDefault: false });
      prisma.address.delete.mockResolvedValue({ id: 1 });

      const result = await addressService.deleteAddress(1, 1);
      expect(result.id).toBe(1);
      expect(prisma.address.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should throw 400 if trying to delete default address when others exist', async () => {
      prisma.address.findFirst.mockResolvedValue({ id: 1, userId: 1, isDefault: true });
      prisma.address.count.mockResolvedValue(1); // One other address exists

      await expect(addressService.deleteAddress(1, 1))
        .rejects.toMatchObject({
          status: 400,
          message: 'Vui lòng đặt một địa chỉ khác làm mặc định trước khi xóa địa chỉ mặc định hiện tại.'
        });
    });

    it('should allow deletion of default address if it is the only address', async () => {
      prisma.address.findFirst.mockResolvedValue({ id: 1, userId: 1, isDefault: true });
      prisma.address.count.mockResolvedValue(0); // No other addresses
      prisma.address.delete.mockResolvedValue({ id: 1 });

      const result = await addressService.deleteAddress(1, 1);
      expect(result.id).toBe(1);
      expect(prisma.address.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
