import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import prisma from '../src/config/prisma.js';
import * as productService from '../src/services/productService.js';
import * as orderIntake from '../src/services/orderIntake.js';
import * as ingredientService from '../src/services/ingredientService.js';
import * as stockService from '../src/services/stockService.js';

describe('Sprint 10 E2E & Business Rules Suite', () => {
  let adminUser = null;
  let staffUser = null;
  let createdCategory = null;
  let createdProductId = null;
  let testIng1Id = null;
  let testIng2Id = null;
  let createdOrderId = null;
  let legacyProductId = null;
  let concurrentIngId = null;

  beforeAll(async () => {
    const adminDbUser = await prisma.user.findFirst({ where: { email: 'admin@pos.com' } });
    const staffDbUser = await prisma.user.findFirst({ where: { email: 'staff@pos.com' } });
    
    adminUser = { id: adminDbUser ? adminDbUser.id : 1, roles: ['ADMIN'] };
    staffUser = { id: staffDbUser ? staffDbUser.id : 2, roles: ['STAFF'] };

    createdCategory = await prisma.category.findFirst({ where: { deletedAt: null } });
    if (!createdCategory) {
      createdCategory = await prisma.category.create({
        data: { name: `Test Category ${Date.now()}` }
      });
    }
  });

  afterAll(async () => {
    // Fixture cleanup in FK relational order
    if (createdOrderId) {
      await prisma.orderItem.deleteMany({ where: { orderId: createdOrderId } });
      await prisma.payment.deleteMany({ where: { orderId: createdOrderId } });
      await prisma.cashTransaction.deleteMany({ where: { orderId: createdOrderId } });
      await prisma.orderStatusHistory.deleteMany({ where: { orderId: createdOrderId } });
      await prisma.order.deleteMany({ where: { id: createdOrderId } });
    }

    if (createdProductId) {
      await prisma.productIngredient.deleteMany({ where: { productId: createdProductId } });
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }

    if (legacyProductId) {
      await prisma.productIngredient.deleteMany({ where: { productId: legacyProductId } });
      await prisma.product.deleteMany({ where: { id: legacyProductId } });
    }

    if (testIng1Id) {
      await prisma.stockAdjustment.deleteMany({ where: { ingredientId: testIng1Id } });
      await prisma.ingredient.deleteMany({ where: { id: testIng1Id } });
    }

    if (testIng2Id) {
      await prisma.stockAdjustment.deleteMany({ where: { ingredientId: testIng2Id } });
      await prisma.ingredient.deleteMany({ where: { id: testIng2Id } });
    }

    if (concurrentIngId) {
      await prisma.stockAdjustment.deleteMany({ where: { ingredientId: concurrentIngId } });
      await prisma.ingredient.deleteMany({ where: { id: concurrentIngId } });
    }
  });

  it('1. Create Test Master Ingredients (Ing1: 100g, Ing2: 200ml)', async () => {
    const ing1 = await prisma.ingredient.create({
      data: { name: `Test Coffee Beans ${Date.now()}`, unit: 'g', currentStock: 100, minStock: 10, costPerUnit: 300 }
    });
    testIng1Id = ing1.id;

    const ing2 = await prisma.ingredient.create({
      data: { name: `Test Condensed Milk ${Date.now()}`, unit: 'ml', currentStock: 200, minStock: 20, costPerUnit: 50 }
    });
    testIng2Id = ing2.id;

    expect(testIng1Id).toBeDefined();
    expect(testIng2Id).toBeDefined();
  });

  it('2. Status Rule Validation: OUT_OF_STOCK with ingredients: [] should throw 400', async () => {
    await expect(productService.createProduct({
      name: 'Invalid Out Of Stock Item',
      categoryId: createdCategory.id,
      price: 30000,
      status: 'OUT_OF_STOCK',
      ingredients: []
    })).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('bắt buộc phải có ít nhất 1 dòng nguyên liệu')
    });
  });

  it('3. Atomic Rollback: Non-existent ingredientId during Product creation should not leave orphan Product', async () => {
    const prodName = `Non Existent Ingredient Product ${Date.now()}`;
    await expect(productService.createProduct({
      name: prodName,
      categoryId: createdCategory.id,
      price: 40000,
      status: 'ACTIVE',
      ingredients: [{ ingredientId: 999999, quantityUsed: 10 }]
    })).rejects.toMatchObject({
      status: 400
    });

    const rolledBackProd = await prisma.product.findFirst({ where: { name: prodName } });
    expect(rolledBackProd).toBeNull();
  });

  it('4. Create ACTIVE Product + Recipe Atomically in 1 Single Transaction', async () => {
    const prod = await productService.createProduct({
      name: `Test Bac Xiu ${Date.now()}`,
      categoryId: createdCategory.id,
      price: 35000,
      status: 'ACTIVE',
      ingredients: [
        { ingredientId: testIng1Id, quantityUsed: 25 },
        { ingredientId: testIng2Id, quantityUsed: 40 }
      ]
    });

    expect(prod).toBeDefined();
    expect(prod.id).toBeDefined();
    expect(prod.productIngredients).toHaveLength(2);
    createdProductId = prod.id;
  });

  it('5. Atomic Stock Guard: Insufficient Stock Order should be blocked with 400', async () => {
    // Ing1 stock: 100g, Ing2: 200ml. Order quantity: 5 Bac Xiu -> Requires 125g Ing1 (> 100g)
    await expect(orderIntake.create(staffUser, {
      orderType: 'IN_STORE',
      paymentMethod: 'CASH',
      items: [{ productId: createdProductId, quantity: 5 }]
    })).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('Không đủ tồn kho nguyên liệu')
    });
  });

  it('6. CASH Order Auto-Completion & Stock Deduction Verification (Case 9)', { timeout: 15000 }, async () => {
    // Order 2 items of Bac Xiu (Requires 50g Ing1, 80ml Ing2)
    const orderResult = await orderIntake.create(staffUser, {
      orderType: 'IN_STORE',
      paymentMethod: 'CASH',
      items: [{ productId: createdProductId, quantity: 2 }]
    });

    expect(orderResult).toBeDefined();
    expect(orderResult.status).toBe('COMPLETED');
    createdOrderId = orderResult.id;

    const updatedIng1 = await prisma.ingredient.findUnique({ where: { id: testIng1Id } });
    const updatedIng2 = await prisma.ingredient.findUnique({ where: { id: testIng2Id } });

    // Explicit Type Conversion & Assertions
    updatedIng1.currentStock = Number(updatedIng1.currentStock);
    updatedIng2.currentStock = Number(updatedIng2.currentStock);

    expect(updatedIng1.currentStock).toBe(50);
    expect(updatedIng2.currentStock).toBe(120);
  });

  it('7. Runtime Safety Gate: Block sale of ACTIVE product lacking recipe in DB', { timeout: 15000 }, async () => {
    const legacyProd = await prisma.product.create({
      data: { name: `Legacy No Recipe Item ${Date.now()}`, categoryId: createdCategory.id, price: 20000, status: 'DISCONTINUED' }
    });
    legacyProductId = legacyProd.id;

    await prisma.product.update({ where: { id: legacyProductId }, data: { status: 'ACTIVE' } });

    await expect(orderIntake.create(staffUser, {
      orderType: 'IN_STORE',
      paymentMethod: 'CASH',
      items: [{ productId: legacyProductId, quantity: 1 }]
    })).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('chưa được cấu hình công thức')
    });
  });

  it('8. PUT /products/:id update status to ACTIVE without ingredients field on recipe-less product should throw 400', async () => {
    await expect(productService.updateProduct(legacyProductId, {
      name: 'Updated Legacy Product',
      categoryId: createdCategory.id,
      price: 25000,
      status: 'ACTIVE'
    })).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('bắt buộc phải có ít nhất 1 dòng nguyên liệu')
    });
  });

  it('9. MỤC 2a: Stock adjustment negative reduction exceeding stock should throw 400', async () => {
    // Current stock of Ing1 is 50g. Try reducing by 60g.
    await expect(stockService.createStockAdjustment(adminUser.id, {
      ingredientId: testIng1Id,
      delta: -60,
      reason: 'Hao hụt vượt tồn kho'
    })).rejects.toMatchObject({
      status: 400,
      message: 'Không đủ tồn kho để điều chỉnh giảm.'
    });
  });

  it('10. MỤC 2b: Concurrent stock reduction requests on same ingredient (Promise.all)', async () => {
    const concIng = await prisma.ingredient.create({
      data: { name: `Concurrent Stock Ing ${Date.now()}`, unit: 'g', currentStock: 100, minStock: 10, costPerUnit: 100 }
    });
    concurrentIngId = concIng.id;

    // Execute two concurrent reductions of -60g on initial stock 100g.
    // Total reduction = 120g > 100g. Only ONE request must succeed; the other MUST fail with 400.
    const results = await Promise.allSettled([
      stockService.createStockAdjustment(adminUser.id, { ingredientId: concurrentIngId, delta: -60, reason: 'Concurrent Adjustment 1' }),
      stockService.createStockAdjustment(adminUser.id, { ingredientId: concurrentIngId, delta: -60, reason: 'Concurrent Adjustment 2' })
    ]);

    const fulfilled = results.filter(r => r.status === 'fulfilled');
    const rejected = results.filter(r => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toMatchObject({
      status: 400,
      message: 'Không đủ tồn kho để điều chỉnh giảm.'
    });

    const finalIng = await prisma.ingredient.findUnique({ where: { id: concurrentIngId } });
    const finalStock = Number(finalIng.currentStock);
    expect(finalStock).toBe(40);
    expect(finalStock).toBeGreaterThanOrEqual(0);
  });

  it('11. MỤC 1: Changing unit of ingredient with currentStock > 0 should throw 400', async () => {
    // testIng1Id has currentStock = 50 (> 0). Try changing unit 'g' -> 'kg'.
    await expect(ingredientService.updateIngredient(testIng1Id, {
      unit: 'kg'
    })).rejects.toMatchObject({
      status: 400,
      message: 'Không thể đổi đơn vị vì nguyên liệu đã có tồn kho hoặc đang dùng trong công thức. Vui lòng tạo nguyên liệu mới với đơn vị đúng.'
    });
  });
});
