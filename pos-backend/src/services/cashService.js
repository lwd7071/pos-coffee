import { errorForStatus } from '../errors/AppError.js';
import prisma from '../config/prisma.js';

/**
 * Lấy danh sách danh mục chi phí
 */
export const getExpenseCategories = async () => {
    return await prisma.expenseCategory.findMany({
        orderBy: { id: 'asc' }
    });
};

/**
 * Tạo danh mục chi phí mới
 */
export const createExpenseCategory = async (data) => {
    const { name, description } = data;

    const existingCategory = await prisma.expenseCategory.findFirst({
        where: {
            name: { equals: name.trim(), mode: 'insensitive' }
        }
    });

    if (existingCategory) {
        throw errorForStatus(409, `Danh mục chi phí "${name}" đã tồn tại.`);
    }

    return await prisma.expenseCategory.create({
        data: {
            name: name.trim(),
            description: description ? description.trim() : null
        }
    });
};

/**
 * Lấy danh sách giao dịch thu/chi
 */
export const getCashTransactions = async () => {
    return await prisma.cashTransaction.findMany({
        include: {
            expenseCategory: {
                select: { id: true, name: true }
            },
            user: {
                select: { id: true, name: true }
            }
        },
        orderBy: { createdAt: 'desc' }
    });
};

/**
 * Tạo giao dịch thu chi thủ công
 * @param {number} createdById - ID người tạo giao dịch (ADMIN)
 * @param {Object} data - Dữ liệu giao dịch
 */
export const createCashTransaction = async (createdById, data) => {
    const { type, paymentMethod, amount, description, expenseCategoryId } = data;

    // Validate theo loại thu/chi
    if (type === 'EXPENSE') {
        if (!expenseCategoryId) {
            throw errorForStatus(400, 'Danh mục chi phí bắt buộc phải có đối với giao dịch CHI.');
        }

        const category = await prisma.expenseCategory.findUnique({
            where: { id: expenseCategoryId }
        });

        if (!category) {
            throw errorForStatus(400, 'Danh mục chi phí không tồn tại.');
        }
    }

    const transaction = await prisma.cashTransaction.create({
        data: {
            type,
            referenceType: 'MANUAL',
            paymentMethod,
            amount: Number(amount),
            description: description.trim(),
            expenseCategoryId: type === 'EXPENSE' ? expenseCategoryId : null,
            createdBy: createdById,
            orderId: null
        }
    });

    return transaction;
};

/**
 * Báo cáo tổng hợp quỹ thu chi
 * @param {Object} queryFilters - { from, to, paymentMethod }
 */
export const getCashTransactionsSummary = async (queryFilters = {}) => {
    const { from, to, paymentMethod } = queryFilters;

    const now = new Date();
    const defaultFrom = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0));
    const defaultTo = new Date();

    const startDate = from ? new Date(from) : defaultFrom;
    const endDate = to ? new Date(to) : defaultTo;
    if (to) {
        endDate.setUTCHours(23, 59, 59, 999);
    }

    const where = {
        createdAt: {
            gte: startDate,
            lte: endDate
        }
    };

    if (paymentMethod) {
        where.paymentMethod = paymentMethod;
    }

    const transactions = await prisma.cashTransaction.findMany({
        where,
        include: {
            expenseCategory: {
                select: { name: true }
            }
        }
    });

    // Tính toán số liệu tổng hợp
    let totalIncome = 0;
    let totalExpense = 0;
    
    const byPaymentMethod = {
        CASH: { income: 0, expense: 0 },
        BANKING: { income: 0, expense: 0 },
        MOMO: { income: 0, expense: 0 },
        VNPAY: { income: 0, expense: 0 },
        LEGACY: { income: 0, expense: 0 }
    };

    const categoryMap = {};

    transactions.forEach(t => {
        const amt = Number(t.amount);
        if (t.type === 'INCOME') {
            totalIncome += amt;
            const methodSummary = byPaymentMethod[t.paymentMethod] || byPaymentMethod.LEGACY;
            methodSummary.income += amt;
        } else if (t.type === 'EXPENSE') {
            totalExpense += amt;
            const methodSummary = byPaymentMethod[t.paymentMethod] || byPaymentMethod.LEGACY;
            methodSummary.expense += amt;
            if (t.expenseCategory) {
                const catName = t.expenseCategory.name;
                categoryMap[catName] = (categoryMap[catName] || 0) + amt;
            }
        }
    });

    const netProfit = totalIncome - totalExpense;

    const byCategory = Object.entries(categoryMap).map(([category, totalExpense]) => ({
        category,
        totalExpense
    }));

    return {
        period: {
            from: startDate.toISOString().split('T')[0],
            to: endDate.toISOString().split('T')[0]
        },
        totalIncome,
        totalExpense,
        netProfit,
        byPaymentMethod,
        byCategory
    };
};
