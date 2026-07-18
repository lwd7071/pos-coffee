import prisma from '../config/prisma.js';
import { deleteFromSupabase } from '../middlewares/uploadMiddleware.js';

/**
 * Lấy danh sách Products (hỗ trợ phân trang, tìm kiếm, lọc)
 * @param {Object} filters - { name, categoryId, status, search, minPrice, maxPrice }
 * @param {Object} pagination - { skip, limit }
 */
export const getProducts = async (filters = {}, pagination = {}) => {
    const { name, categoryId, status, search, minPrice, maxPrice } = filters;
    const { skip, limit } = pagination;

    const where = {
        deletedAt: null // Loại trừ sản phẩm đã bị xóa mềm
    };

    if (categoryId) {
        where.categoryId = parseInt(categoryId);
    }

    if (status) {
        where.status = status;
    }

    if (search) {
        where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } }
        ];
    } else if (name) {
        where.name = { contains: name, mode: 'insensitive' };
    }

    // Lọc theo khoảng giá
    if (minPrice !== undefined || maxPrice !== undefined) {
        where.price = {};
        if (minPrice !== undefined) where.price.gte = parseFloat(minPrice);
        if (maxPrice !== undefined) where.price.lte = parseFloat(maxPrice);
    }

    const [products, total] = await prisma.$transaction([
        prisma.product.findMany({
            where,
            skip,
            take: limit,
            include: {
                category: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.product.count({ where })
    ]);

    return { products, total };
};

/**
 * Lấy chi tiết Product theo ID
 * @param {number} id 
 */
export const getProductById = async (id) => {
    const product = await prisma.product.findFirst({
        where: {
            id,
            deletedAt: null
        },
        include: {
            category: {
                select: {
                    id: true,
                    name: true
                }
            }
        }
    });

    if (!product) {
        throw { status: 404, message: 'Sản phẩm không tồn tại hoặc đã bị xóa.' };
    }

    return product;
};

/**
 * Tạo Product mới
 * @param {Object} data - { categoryId, name, description, price, status, imageUrl }
 */
export const createProduct = async (data) => {
    const { categoryId, name, description, price, status, imageUrl } = data;

    // Kiểm tra danh mục tồn tại và hoạt động
    const category = await prisma.category.findFirst({
        where: { id: categoryId, deletedAt: null }
    });

    if (!category) {
        throw { status: 400, message: 'Danh mục sản phẩm không tồn tại hoặc đã bị xóa.' };
    }

    const product = await prisma.product.create({
        data: {
            name,
            categoryId,
            price: parseFloat(price),
            description: description || null,
            status: status || 'ACTIVE',
            imageUrl: imageUrl || null
        },
        include: {
            category: {
                select: {
                    id: true,
                    name: true
                }
            }
        }
    });

    return product;
};

/**
 * Cập nhật Product (Xóa ảnh cũ trên Supabase nếu cập nhật ảnh mới)
 * @param {number} id 
 * @param {Object} data - { categoryId, name, description, price, status, imageUrl }
 */
export const updateProduct = async (id, data) => {
    const { categoryId, name, description, price, status, imageUrl } = data;

    // Kiểm tra sản phẩm tồn tại
    const product = await prisma.product.findFirst({
        where: { id, deletedAt: null }
    });

    if (!product) {
        // Nếu upload ảnh mới nhưng cập nhật thất bại thì xóa ảnh mới vừa upload để tránh rác storage
        if (imageUrl) {
            await deleteFromSupabase(imageUrl);
        }
        throw { status: 404, message: 'Sản phẩm không tồn tại hoặc đã bị xóa.' };
    }

    // Kiểm tra danh mục nếu được đổi
    if (categoryId && categoryId !== product.categoryId) {
        const category = await prisma.category.findFirst({
            where: { id: categoryId, deletedAt: null }
        });
        if (!category) {
            if (imageUrl) {
                await deleteFromSupabase(imageUrl);
            }
            throw { status: 400, message: 'Danh mục sản phẩm không tồn tại hoặc đã bị xóa.' };
        }
    }

    // Nếu cập nhật ảnh mới, thực hiện xóa ảnh cũ
    const oldImageUrl = product.imageUrl;

    const updatedProduct = await prisma.product.update({
        where: { id },
        data: {
            ...(name && { name }),
            ...(categoryId && { categoryId }),
            ...(price !== undefined && { price: parseFloat(price) }),
            ...(description !== undefined && { description }),
            ...(status && { status }),
            ...(imageUrl !== undefined && { imageUrl })
        },
        include: {
            category: {
                select: {
                    id: true,
                    name: true
                }
            }
        }
    });

    // Xóa ảnh cũ trên Supabase Storage nếu upload thành công ảnh mới
    if (imageUrl && oldImageUrl && oldImageUrl !== imageUrl) {
        await deleteFromSupabase(oldImageUrl);
    }

    return updatedProduct;
};

/**
 * Soft delete Product (Đánh dấu deletedAt + chuyển trạng thái thành DISCONTINUED)
 * @param {number} id 
 */
export const deleteProduct = async (id) => {
    const product = await prisma.product.findFirst({
        where: { id, deletedAt: null }
    });

    if (!product) {
        throw { status: 404, message: 'Sản phẩm không tồn tại hoặc đã bị xóa.' };
    }

    await prisma.product.update({
        where: { id },
        data: {
            deletedAt: new Date(),
            status: 'DISCONTINUED'
        }
    });

    return { id, message: 'Xóa sản phẩm thành công.' };
};
