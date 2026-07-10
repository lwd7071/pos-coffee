import { PrismaClient } from '@prisma/client';

// Tạo đối tượng prisma để kết nối database, bật log query khi ở môi trường development
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

// Xuất đối tượng để controller sử dụng
export default prisma;