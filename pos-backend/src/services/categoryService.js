import { errorForStatus } from '../errors/AppError.js';
import prisma from '../config/prisma.js';

/**
 * Lấy danh sách Categories (hỗ trợ phân trang, tìm kiếm)
 * Nếu không truyền pagination, mặc định trả về tất cả để tiện dùng cho dropdown select
 * @param {Object} filters - { name }
 * @param {Object} pagination - { skip, limit }
 */
export const getCategories = async (filters = {}, pagination = null) => {
    const { name } = filters;

    const where = {
        deletedAt: null
    };

    if (name) {
        where.name = { contains: name, mode: 'insensitive' };
    }

    if (pagination) {
        const { skip, limit } = pagination;
        const [categories, total] = await prisma.$transaction([
            prisma.category.findMany({
                where,
                skip,
                take: limit,
                orderBy: { name: 'asc' }
            }),
            prisma.category.count({ where })
        ]);
        return { categories, total };
    }

    const categories = await prisma.category.findMany({
        where,
        orderBy: { name: 'asc' }
    });
    return { categories, total: categories.length };
};

/**
 * Lấy chi tiết Category theo ID
 * @param {number} id 
 */
export const getCategoryById = async (id) => {
    const category = await prisma.category.findFirst({
        where: {
            id,
            deletedAt: null
        }
    });

    if (!category) {
        throw errorForStatus(404, 'Danh mục không tồn tại hoặc đã bị xóa.');
    }

    return category;
};

/**
 * Tạo Category mới (Xử lý thông minh nếu trùng tên nhưng đã bị soft delete thì khôi phục)
 * @param {Object} data - { name, description }
 */
export const createCategory = async (data) => {
    const { name, description } = data;

    // Tìm kiếm xem đã có danh mục trùng tên chưa (kể cả đã bị xóa mềm)
    const existingCategory = await prisma.category.findUnique({
        where: { name }
    });

    if (existingCategory) {
        if (existingCategory.deletedAt) {
            // Khôi phục danh mục đã bị xóa mềm
            const restoredCategory = await prisma.category.update({
                where: { id: existingCategory.id },
                data: {
                    deletedAt: null,
                    description: description !== undefined ? description : existingCategory.description
                }
            });
            return restoredCategory;
        }
        throw errorForStatus(409, 'Danh mục với tên này đã tồn tại.');
    }

    const category = await prisma.category.create({
        data: {
            name,
            description: description || null
        }
    });

    return category;
};

/**
 * Cập nhật Category
 * @param {number} id 
 * @param {Object} data - { name, description }
 */
export const updateCategory = async (id, data) => {
    const { name, description } = data;

    const category = await prisma.category.findFirst({
        where: { id, deletedAt: null }
    });

    if (!category) {
        throw errorForStatus(404, 'Danh mục không tồn tại hoặc đã bị xóa.');
    }

    if (name && name !== category.name) {
        const existingCategory = await prisma.category.findUnique({
            where: { name }
        });
        if (existingCategory) {
            if (existingCategory.deletedAt) {
                throw errorForStatus(400, 'Tên danh mục này đã tồn tại trong danh sách bị xóa mềm. Hãy khôi phục hoặc dùng tên khác.');
            }
            throw errorForStatus(409, 'Tên danh mục này đã được sử dụng.');
        }
    }

    const updatedCategory = await prisma.category.update({
        where: { id },
        data: {
            ...(name && { name }),
            ...(description !== undefined && { description })
        }
    });

    return updatedCategory;
};

/**
 * Soft delete Category (Chỉ cho phép xóa nếu không còn sản phẩm hoạt động)
 * @param {number} id 
 */
export const deleteCategory = async (id) => {
    const category = await prisma.category.findFirst({
        where: { id, deletedAt: null }
    });

    if (!category) {
        throw errorForStatus(404, 'Danh mục không tồn tại hoặc đã bị xóa.');
    }

    // Kiểm tra xem có sản phẩm nào thuộc danh mục này chưa bị xóa mềm không
    const activeProductsCount = await prisma.product.count({
        where: {
            categoryId: id,
            deletedAt: null
        }
    });

    if (activeProductsCount > 0) {
        throw errorForStatus(400, 'Không thể xóa danh mục này vì vẫn còn sản phẩm đang hoạt động thuộc danh mục.');
    }

    await prisma.category.update({
        where: { id },
        data: {
            deletedAt: new Date()
        }
    });

    return { id, message: 'Xóa danh mục thành công.' };
};
