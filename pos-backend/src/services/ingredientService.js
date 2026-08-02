import { errorForStatus } from '../errors/AppError.js';
import prisma from '../config/prisma.js';

/**
 * Lấy danh sách nguyên liệu chưa xóa
 */
export const getIngredients = async () => {
    return await prisma.ingredient.findMany({
        where: { deletedAt: null },
        orderBy: { id: 'desc' }
    });
};

/**
 * Lấy danh sách nguyên liệu dưới mức tồn tối thiểu
 */
export const getLowStockIngredients = async () => {
    const ingredients = await prisma.ingredient.findMany({
        where: { deletedAt: null }
    });
    return ingredients.filter(ing => Number(ing.currentStock) < Number(ing.minStock));
};

/**
 * Tạo mới nguyên liệu
 * @param {Object} data - Dữ liệu nguyên liệu
 */
export const createIngredient = async (data) => {
    const { name, unit, minStock, costPerUnit } = data;

    // Kiểm tra trùng tên nguyên liệu (chỉ kiểm tra với nguyên liệu chưa xóa)
    const existingIngredient = await prisma.ingredient.findFirst({
        where: {
            name: { equals: name.trim(), mode: 'insensitive' },
            deletedAt: null
        }
    });

    if (existingIngredient) {
        throw errorForStatus(409, `Nguyên liệu "${name}" đã tồn tại.`);
    }

    return await prisma.ingredient.create({
        data: {
            name: name.trim(),
            unit: unit.trim(),
            minStock: minStock || 0,
            costPerUnit: costPerUnit || 0,
            currentStock: 0
        }
    });
};

/**
 * Cập nhật nguyên liệu
 * @param {number} id - Ingredient ID
 * @param {Object} data - Dữ liệu cập nhật
 */
export const updateIngredient = async (id, data) => {
    const { name, unit, minStock, costPerUnit } = data;

    const ingredient = await prisma.ingredient.findUnique({
        where: { id }
    });

    if (!ingredient || ingredient.deletedAt) {
        throw errorForStatus(404, 'Nguyên liệu không tồn tại.');
    }

    if (name && name.trim().toLowerCase() !== ingredient.name.toLowerCase()) {
        const duplicateIngredient = await prisma.ingredient.findFirst({
            where: {
                name: { equals: name.trim(), mode: 'insensitive' },
                deletedAt: null
            }
        });

        if (duplicateIngredient) {
            throw errorForStatus(409, `Nguyên liệu "${name}" đã tồn tại.`);
        }
    }

    if (unit !== undefined && unit.trim() !== ingredient.unit) {
        const hasStock = Number(ingredient.currentStock) > 0;
        const recipeCount = await prisma.productIngredient.count({
            where: {
                ingredientId: id,
                product: {
                    deletedAt: null
                }
            }
        });

        if (hasStock || recipeCount > 0) {
            throw errorForStatus(400, 'Không thể đổi đơn vị vì nguyên liệu đã có tồn kho hoặc đang dùng trong công thức. Vui lòng tạo nguyên liệu mới với đơn vị đúng.');
        }
    }

    return await prisma.ingredient.update({
        where: { id },
        data: {
            ...(name !== undefined && { name: name.trim() }),
            ...(unit !== undefined && { unit: unit.trim() }),
            ...(minStock !== undefined && { minStock }),
            ...(costPerUnit !== undefined && { costPerUnit })
        }
    });
};

/**
 * Soft delete nguyên liệu (Chặn nếu đang có trong công thức)
 * @param {number} id - Ingredient ID
 */
export const deleteIngredient = async (id) => {
    const ingredient = await prisma.ingredient.findUnique({
        where: { id }
    });

    if (!ingredient || ingredient.deletedAt) {
        throw errorForStatus(404, 'Nguyên liệu không tồn tại.');
    }

    // Chặn xóa nếu nguyên liệu đang được dùng trong công thức của bất kỳ sản phẩm nào hoạt động (chưa xóa mềm)
    const recipeCount = await prisma.productIngredient.count({
        where: {
            ingredientId: id,
            product: {
                deletedAt: null
            }
        }
    });

    if (recipeCount > 0) {
        throw errorForStatus(400, 'Không thể xóa nguyên liệu này vì vẫn còn sản phẩm đang sử dụng trong công thức. Vui lòng cập nhật công thức sản phẩm trước.');
    }

    await prisma.ingredient.update({
        where: { id },
        data: { deletedAt: new Date() }
    });

    return { id, message: 'Xóa nguyên liệu thành công.' };
};
