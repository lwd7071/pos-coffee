import { errorForStatus } from '../errors/AppError.js';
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
            throw errorForStatus(404, 'Nguyên liệu không tồn tại.');
        }

        // Tăng tồn kho nguyên liệu (không tự cập nhật costPerUnit trong bảng Ingredient theo yêu cầu của bạn)
        await tx.ingredient.update({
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
    const numericDelta = Number(delta);

    return await prisma.$transaction(async (tx) => {
        // Kiểm tra nguyên liệu tồn tại và hoạt động
        const ingredient = await tx.ingredient.findUnique({
            where: { id: ingredientId }
        });

        if (!ingredient || ingredient.deletedAt) {
            throw errorForStatus(404, 'Nguyên liệu không tồn tại.');
        }

        if (numericDelta >= 0) {
            await tx.ingredient.update({
                where: { id: ingredientId },
                data: {
                    currentStock: {
                        increment: numericDelta
                    }
                }
            });
        } else {
            const absDelta = Math.abs(numericDelta);
            const result = await tx.ingredient.updateMany({
                where: {
                    id: ingredientId,
                    currentStock: { gte: absDelta }
                },
                data: {
                    currentStock: {
                        decrement: absDelta
                    }
                }
            });

            if (result.count === 0) {
                throw errorForStatus(400, 'Không đủ tồn kho để điều chỉnh giảm.');
            }
        }

        // Tạo bản ghi StockAdjustment
        const stockAdjustment = await tx.stockAdjustment.create({
            data: {
                ingredientId,
                delta: numericDelta,
                reason: reason.trim(),
                adjustedBy: adjustedById
            }
        });

        return stockAdjustment;
    });
};
