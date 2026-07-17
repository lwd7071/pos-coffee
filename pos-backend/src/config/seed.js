import prisma from './prisma.js';

/**
 * Tự động tạo các role mặc định (ADMIN, STAFF, USER) nếu chưa tồn tại trong Database
 */
export const seedRoles = async () => {
    try {
        const roles = [
            { name: 'ADMIN', description: 'Quản trị viên toàn quyền hệ thống' },
            { name: 'STAFF', description: 'Nhân viên cửa hàng (xử lý đơn, quản lý kho)' },
            { name: 'USER', description: 'Khách hàng mua hàng trực tuyến' }
        ];

        for (const role of roles) {
            await prisma.role.upsert({
                where: { name: role.name },
                update: {}, // Không thay đổi nếu đã tồn tại
                create: {
                    name: role.name,
                    description: role.description,
                },
            });
        }
        console.log('Tự động kiểm tra và khởi tạo Roles thành công.');
    } catch (error) {
        console.error('Lỗi khi seed roles:', error);
    }
};
