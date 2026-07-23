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
 * Lấy chi tiết Product theo ID (Bao gồm công thức chế biến)
 * @param {number} id 
 */
export const getProductById = async (id) => {
    const product = await prisma.product.findFirst({
        where: {
            id: parseInt(id),
            deletedAt: null
        },
        include: {
            category: {
                select: {
                    id: true,
                    name: true
                }
            },
            productIngredients: {
                include: {
                    ingredient: {
                        select: {
                            id: true,
                            name: true,
                            unit: true,
                            costPerUnit: true
                        }
                    }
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
 * Lấy danh sách công thức chế biến của sản phẩm
 * @param {number} productId 
 */
export const getProductRecipe = async (productId) => {
    const product = await prisma.product.findFirst({
        where: { id: parseInt(productId), deletedAt: null }
    });

    if (!product) {
        throw { status: 404, message: 'Sản phẩm không tồn tại.' };
    }

    return await prisma.productIngredient.findMany({
        where: { productId: parseInt(productId) },
        include: {
            ingredient: {
                select: {
                    id: true,
                    name: true,
                    unit: true,
                    costPerUnit: true
                }
            }
        }
    });
};

/**
 * Cập nhật riêng công thức chế biến của sản phẩm
 * @param {number} productId 
 * @param {Array} ingredients - [{ ingredientId, quantityUsed }]
 */
export const updateProductRecipe = async (productId, ingredients = []) => {
    const pId = parseInt(productId);

    const product = await prisma.product.findFirst({
        where: { id: pId, deletedAt: null }
    });

    if (!product) {
        throw { status: 404, message: 'Sản phẩm không tồn tại.' };
    }

    if ((product.status === 'ACTIVE' || product.status === 'OUT_OF_STOCK') && (!ingredients || ingredients.length === 0)) {
        throw { status: 400, message: 'Sản phẩm ở trạng thái Hoạt động (ACTIVE/OUT_OF_STOCK) bắt buộc phải có ít nhất 1 dòng nguyên liệu trừ kho.' };
    }

    // Validate tất cả ingredientId
    if (ingredients && ingredients.length > 0) {
        const ingIds = ingredients.map(i => parseInt(i.ingredientId));
        const validIngs = await prisma.ingredient.findMany({
            where: { id: { in: ingIds }, deletedAt: null }
        });

        if (validIngs.length !== ingIds.length) {
            throw { status: 400, message: 'Một hoặc nhiều nguyên liệu chọn không tồn tại trong hệ thống.' };
        }
    }

    return await prisma.$transaction(async (tx) => {
        await tx.productIngredient.deleteMany({
            where: { productId: pId }
        });

        if (ingredients && ingredients.length > 0) {
            await tx.productIngredient.createMany({
                data: ingredients.map(ing => ({
                    productId: pId,
                    ingredientId: parseInt(ing.ingredientId),
                    quantityUsed: parseFloat(ing.quantityUsed)
                }))
            });
        }

        return await tx.productIngredient.findMany({
            where: { productId: pId },
            include: {
                ingredient: {
                    select: { id: true, name: true, unit: true, costPerUnit: true }
                }
            }
        });
    });
};

/**
 * Tạo Product mới kèm công thức chế biến (Atomic Single Transaction)
 * @param {Object} data - { categoryId, name, description, price, status, imageUrl, ingredients }
 */
export const createProduct = async (data) => {
    const { categoryId, name, description, price, status, imageUrl, ingredients } = data;
    const prodStatus = status || 'ACTIVE';

    // Kiểm tra nguyên tắc công thức cho ACTIVE/OUT_OF_STOCK
    if ((prodStatus === 'ACTIVE' || prodStatus === 'OUT_OF_STOCK') && (!ingredients || ingredients.length === 0)) {
        throw { status: 400, message: 'Sản phẩm ở trạng thái Hoạt động (ACTIVE/OUT_OF_STOCK) bắt buộc phải có ít nhất 1 dòng nguyên liệu trừ kho.' };
    }

    // Kiểm tra danh mục tồn tại và hoạt động
    const category = await prisma.category.findFirst({
        where: { id: parseInt(categoryId), deletedAt: null }
    });

    if (!category) {
        throw { status: 400, message: 'Danh mục sản phẩm không tồn tại hoặc đã bị xóa.' };
    }

    // Validate tất cả ingredientId trong mảng
    if (ingredients && ingredients.length > 0) {
        const ingIds = ingredients.map(i => parseInt(i.ingredientId));
        const validIngs = await prisma.ingredient.findMany({
            where: { id: { in: ingIds }, deletedAt: null }
        });

        if (validIngs.length !== ingIds.length) {
            throw { status: 400, message: 'Một hoặc nhiều nguyên liệu chọn không tồn tại trong hệ thống.' };
        }
    }

    // Atomically create product and productIngredients in single transaction
    return await prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
            data: {
                name: name.trim(),
                categoryId: parseInt(categoryId),
                price: parseFloat(price),
                description: description ? description.trim() : null,
                status: prodStatus,
                imageUrl: imageUrl || null
            },
            include: {
                category: {
                    select: { id: true, name: true }
                }
            }
        });

        if (ingredients && ingredients.length > 0) {
            await tx.productIngredient.createMany({
                data: ingredients.map(ing => ({
                    productId: product.id,
                    ingredientId: parseInt(ing.ingredientId),
                    quantityUsed: parseFloat(ing.quantityUsed)
                }))
            });
        }

        return await tx.product.findFirst({
            where: { id: product.id },
            include: {
                category: { select: { id: true, name: true } },
                productIngredients: {
                    include: {
                        ingredient: { select: { id: true, name: true, unit: true, costPerUnit: true } }
                    }
                }
            }
        });
    });
};

/**
 * Cập nhật Product kèm Công thức chế biến (Atomic Single Transaction)
 * @param {number} id 
 * @param {Object} data - { categoryId, name, description, price, status, imageUrl, ingredients }
 */
export const updateProduct = async (id, data) => {
    const pId = parseInt(id);
    const { categoryId, name, description, price, status, imageUrl, ingredients } = data;

    const existingProduct = await prisma.product.findFirst({
        where: { id: pId, deletedAt: null },
        include: { productIngredients: true }
    });

    if (!existingProduct) {
        if (imageUrl) await deleteFromSupabase(imageUrl);
        throw { status: 404, message: 'Sản phẩm không tồn tại hoặc đã bị xóa.' };
    }

    const targetStatus = status || existingProduct.status;

    // Evaluate recipe requirement for target status
    if (targetStatus === 'ACTIVE' || targetStatus === 'OUT_OF_STOCK') {
        if (ingredients !== undefined) {
            if (!ingredients || ingredients.length === 0) {
                if (imageUrl) await deleteFromSupabase(imageUrl);
                throw { status: 400, message: 'Sản phẩm ở trạng thái Hoạt động (ACTIVE/OUT_OF_STOCK) bắt buộc phải có ít nhất 1 dòng nguyên liệu trừ kho.' };
            }
        } else if (existingProduct.productIngredients.length === 0) {
            if (imageUrl) await deleteFromSupabase(imageUrl);
            throw { status: 400, message: 'Sản phẩm ở trạng thái Hoạt động (ACTIVE/OUT_OF_STOCK) bắt buộc phải có ít nhất 1 dòng nguyên liệu trừ kho.' };
        }
    }

    if (categoryId && categoryId !== existingProduct.categoryId) {
        const category = await prisma.category.findFirst({
            where: { id: parseInt(categoryId), deletedAt: null }
        });
        if (!category) {
            if (imageUrl) await deleteFromSupabase(imageUrl);
            throw { status: 400, message: 'Danh mục sản phẩm không tồn tại hoặc đã bị xóa.' };
        }
    }

    if (ingredients && ingredients.length > 0) {
        const ingIds = ingredients.map(i => parseInt(i.ingredientId));
        const validIngs = await prisma.ingredient.findMany({
            where: { id: { in: ingIds }, deletedAt: null }
        });

        if (validIngs.length !== ingIds.length) {
            if (imageUrl) await deleteFromSupabase(imageUrl);
            throw { status: 400, message: 'Một hoặc nhiều nguyên liệu chọn không tồn tại trong hệ thống.' };
        }
    }

    const oldImageUrl = existingProduct.imageUrl;

    const updatedProduct = await prisma.$transaction(async (tx) => {
        await tx.product.update({
            where: { id: pId },
            data: {
                ...(name && { name: name.trim() }),
                ...(categoryId && { categoryId: parseInt(categoryId) }),
                ...(price !== undefined && { price: parseFloat(price) }),
                ...(description !== undefined && { description: description.trim() }),
                ...(status && { status }),
                ...(imageUrl !== undefined && { imageUrl })
            }
        });

        if (ingredients !== undefined) {
            await tx.productIngredient.deleteMany({
                where: { productId: pId }
            });

            if (ingredients.length > 0) {
                await tx.productIngredient.createMany({
                    data: ingredients.map(ing => ({
                        productId: pId,
                        ingredientId: parseInt(ing.ingredientId),
                        quantityUsed: parseFloat(ing.quantityUsed)
                    }))
                });
            }
        }

        return await tx.product.findFirst({
            where: { id: pId },
            include: {
                category: { select: { id: true, name: true } },
                productIngredients: {
                    include: {
                        ingredient: { select: { id: true, name: true, unit: true, costPerUnit: true } }
                    }
                }
            }
        });
    });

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
    const pId = parseInt(id);
    const product = await prisma.product.findFirst({
        where: { id: pId, deletedAt: null }
    });

    if (!product) {
        throw { status: 404, message: 'Sản phẩm không tồn tại hoặc đã bị xóa.' };
    }

    await prisma.product.update({
        where: { id: pId },
        data: {
            deletedAt: new Date(),
            status: 'DISCONTINUED'
        }
    });

    return { id: pId, message: 'Xóa sản phẩm thành công.' };
};

