import prisma from '../config/prisma.js';

/**
 * Lấy lịch sử nhập kho
 */
export const getStockImports = async () => {
    return await prisma.stockImport.findMany({
        include: {
            ingredient: {
                select: { id: true, name: true, unit: true }
            },
            user: {
                select: { id: true, name: true }
            }
        },
        orderBy: { importedAt: 'desc' }
    });
};

/**
 * Nhập kho nguyên liệu mới
 * @param {number} importedById - ID nhân viên thực hiện
 * @param {Object} data - { ingredientId, quantity, costPerUnit, supplier }
 */
export const createStockImport = async (importedById, data) => {
    const { ingredientId, quantity, costPerUnit, supplier } = data;

    return await prisma.$transaction(async (tx) => {
        // Kiểm tra nguyên liệu tồn tại và hoạt động
        const ingredient = await tx.ingredient.findUnique({
            where: { id: ingredientId }
        });

        if (!ingredient || ingredient.deletedAt) {
            throw { status: 404, message: 'Nguyên liệu không tồn tại.' };
        }

        // Tăng tồn kho nguyên liệu (không tự cập nhật costPerUnit trong bảng Ingredient theo yêu cầu của bạn)
        const updatedIngredient = await tx.ingredient.update({
            where: { id: ingredientId },
            data: {
                currentStock: {
                    increment: Number(quantity)
                }
            }
        });

        // Tạo bản ghi StockImport
        const totalCost = Number(quantity) * Number(costPerUnit);
        const stockImport = await tx.stockImport.create({
            data: {
                ingredientId,
                quantity,
                costPerUnit,
                totalCost,
                supplier: supplier ? supplier.trim() : null,
                importedBy: importedById
            }
        });

        return stockImport;
    });
};

/**
 * Lấy lịch sử điều chỉnh kho
 */
export const getStockAdjustments = async () => {
    return await prisma.stockAdjustment.findMany({
        include: {
            ingredient: {
                select: { id: true, name: true, unit: true }
            },
            user: {
                select: { id: true, name: true }
            }
        },
        orderBy: { createdAt: 'desc' }
    });
};

/**
 * Điều chỉnh tồn kho thủ công
 * @param {number} adjustedById - ID người thực hiện điều chỉnh (ADMIN)
 * @param {Object} data - { ingredientId, delta, reason }
 */
export const createStockAdjustment = async (adjustedById, data) => {
    const { ingredientId, delta, reason } = data;

    return await prisma.$transaction(async (tx) => {
        // Kiểm tra nguyên liệu tồn tại và hoạt động
        const ingredient = await tx.ingredient.findUnique({
            where: { id: ingredientId }
        });

        if (!ingredient || ingredient.deletedAt) {
            throw { status: 404, message: 'Nguyên liệu không tồn tại.' };
        }

        // Kiểm tra nếu điều chỉnh âm vượt quá số lượng tồn hiện tại
        const newStock = Number(ingredient.currentStock) + Number(delta);
        if (newStock < 0) {
            throw {
                status: 400,
                message: `Số lượng điều chỉnh vượt quá lượng tồn kho hiện tại (Tồn kho hiện tại: ${Number(ingredient.currentStock)}).`
            };
        }

        // Cập nhật tồn kho nguyên liệu
        await tx.ingredient.update({
            where: { id: ingredientId },
            data: {
                currentStock: newStock
            }
        });

        // Tạo bản ghi StockAdjustment
        const stockAdjustment = await tx.stockAdjustment.create({
            data: {
                ingredientId,
                delta,
                reason: reason.trim(),
                adjustedBy: adjustedById
            }
        });

        return stockAdjustment;
    });
};
