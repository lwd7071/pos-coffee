import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import prisma from '../src/config/prisma.js';
import * as tableService from '../src/services/tableService.js';
import * as orderIntake from '../src/services/orderIntake.js';
import * as paymentAccountService from '../src/services/paymentAccountService.js';

describe('Sprint 11 E2E & Business Rules Suite (Table CRUD & Payment Accounts)', () => {
  let staffUser = null;
  let createdCategory = null;
  let testProductId = null;
  let testIngredientId = null;

  let testTable1Id = null;
  let testTable2Id = null;
  let testOrderId = null;
  let counterOrderId = null;
  const qrOrderIds = [];
  const qrAccountIds = [];

  let server = null;
  let baseUrl = '';
  let staffToken = '';

  beforeAll(async () => {
    // Start HTTP test server on dynamic port
    server = app.listen(0);
    const port = server.address().port;
    baseUrl = `http://localhost:${port}/api/v1`;

    const staffDbUser = await prisma.user.findFirst({ where: { email: 'staff@pos.com' } });
    
    staffUser = { id: staffDbUser ? staffDbUser.id : 2, roles: ['STAFF'] };

    staffToken = jwt.sign(
      { userId: staffUser.id },
      process.env.JWT_SECRET || 'pos_super_secret_key_2026',
      { expiresIn: '1h' }
    );

    createdCategory = await prisma.category.findFirst({ where: { deletedAt: null } });
    if (!createdCategory) {
      createdCategory = await prisma.category.create({
        data: { name: `Sprint 11 Category ${Date.now()}` }
      });
    }

    const ing = await prisma.ingredient.create({
      data: { name: `Sprint 11 Ing ${Date.now()}`, unit: 'g', currentStock: 500, minStock: 10, costPerUnit: 100 }
    });
    testIngredientId = ing.id;

    const prod = await prisma.product.create({
      data: {
        name: `Sprint 11 Product ${Date.now()}`,
        categoryId: createdCategory.id,
        price: 25000,
        status: 'ACTIVE',
        productIngredients: {
          create: [{ ingredientId: testIngredientId, quantityUsed: 10 }]
        }
      }
    });
    testProductId = prod.id;
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (testOrderId) {
      await prisma.orderItem.deleteMany({ where: { orderId: testOrderId } });
      await prisma.payment.deleteMany({ where: { orderId: testOrderId } });
      await prisma.cashTransaction.deleteMany({ where: { orderId: testOrderId } });
      await prisma.orderStatusHistory.deleteMany({ where: { orderId: testOrderId } });
      await prisma.order.deleteMany({ where: { id: testOrderId } });
    }

    if (counterOrderId) {
      await prisma.orderItem.deleteMany({ where: { orderId: counterOrderId } });
      await prisma.payment.deleteMany({ where: { orderId: counterOrderId } });
      await prisma.cashTransaction.deleteMany({ where: { orderId: counterOrderId } });
      await prisma.orderStatusHistory.deleteMany({ where: { orderId: counterOrderId } });
      await prisma.order.deleteMany({ where: { id: counterOrderId } });
    }

    if (qrOrderIds.length || qrAccountIds.length) {
      const cleanupErrors = [];
      const cleanup = async (label, operation) => {
        try {
          await operation();
        } catch (error) {
          cleanupErrors.push({ label, message: error.message, code: error.code });
        }
      };

      if (qrOrderIds.length) {
        await cleanup('cash_transactions', () => prisma.cashTransaction.deleteMany({ where: { orderId: { in: qrOrderIds } } }));
        await cleanup('order_status_history', () => prisma.orderStatusHistory.deleteMany({ where: { orderId: { in: qrOrderIds } } }));
        await cleanup('order_items', () => prisma.orderItem.deleteMany({ where: { orderId: { in: qrOrderIds } } }));
        await cleanup('payments', () => prisma.payment.deleteMany({ where: { orderId: { in: qrOrderIds } } }));
        await cleanup('orders', () => prisma.order.deleteMany({ where: { id: { in: qrOrderIds } } }));
      }
      if (qrAccountIds.length) {
        await cleanup('payment_accounts', () => prisma.paymentAccount.deleteMany({ where: { id: { in: qrAccountIds } } }));
      }

      const remainingOrderIds = qrOrderIds.length
        ? (await prisma.order.findMany({ where: { id: { in: qrOrderIds } }, select: { id: true } })).map(order => order.id)
        : [];
      const remainingAccountIds = qrAccountIds.length
        ? (await prisma.paymentAccount.findMany({ where: { id: { in: qrAccountIds } }, select: { id: true } })).map(account => account.id)
        : [];

      if (cleanupErrors.length || remainingOrderIds.length || remainingAccountIds.length) {
        const cleanupReport = { cleanupErrors, remainingOrderIds, remainingAccountIds };
        console.error('Sprint 11 QR fixture cleanup failed:', JSON.stringify(cleanupReport, null, 2));
        throw new Error('Sprint 11 QR fixture cleanup failed: ' + JSON.stringify(cleanupReport));
      }
    }

    if (testTable1Id) {
      await prisma.order.deleteMany({ where: { tableId: testTable1Id } });
      await prisma.table.deleteMany({ where: { id: testTable1Id } });
    }

    if (testTable2Id) {
      await prisma.order.deleteMany({ where: { tableId: testTable2Id } });
      await prisma.table.deleteMany({ where: { id: testTable2Id } });
    }

    if (testProductId) {
      await prisma.productIngredient.deleteMany({ where: { productId: testProductId } });
      await prisma.product.deleteMany({ where: { id: testProductId } });
    }

    if (testIngredientId) {
      await prisma.stockAdjustment.deleteMany({ where: { ingredientId: testIngredientId } });
      await prisma.ingredient.deleteMany({ where: { id: testIngredientId } });
    }
  }, 20000);

  it('1. Create Table successfully with zone & capacity', async () => {
    const tableName = `Bàn Vip ${Date.now()}`;
    const table = await tableService.createTable({
      tableName,
      zone: 'Tầng 2 - Sân Thượng',
      capacity: 8,
      status: 'AVAILABLE'
    });

    expect(table).toBeDefined();
    expect(table.id).toBeDefined();
    expect(table.tableName).toBe(tableName);
    expect(table.zone).toBe('Tầng 2 - Sân Thượng');
    expect(table.capacity).toBe(8);
    expect(table.status).toBe('AVAILABLE');

    testTable1Id = table.id;
  });

  it('2. Block duplicate tableName on creation with 409 Conflict', async () => {
    const existingTable = await prisma.table.findUnique({ where: { id: testTable1Id } });

    await expect(tableService.createTable({
      tableName: existingTable.tableName.toLowerCase(), // Case-insensitive test
      zone: 'Tầng 1',
      capacity: 4
    })).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('đã tồn tại')
    });
  });

  it('3. Block duplicate tableName on update (excluding itself) with 409 Conflict', async () => {
    const table2 = await tableService.createTable({
      tableName: `Bàn 02 ${Date.now()}`,
      zone: 'Tầng 1',
      capacity: 4
    });
    testTable2Id = table2.id;

    const table1 = await prisma.table.findUnique({ where: { id: testTable1Id } });

    // Attempt to update table2's name to table1's name -> expect 409
    await expect(tableService.updateTable(testTable2Id, {
      tableName: table1.tableName
    })).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('đã tồn tại')
    });

    // Updating table2 without changing name should succeed
    const updatedTable2 = await tableService.updateTable(testTable2Id, {
      tableName: table2.tableName,
      capacity: 6
    });
    expect(updatedTable2.capacity).toBe(6);
  });

  it('4. Valid Table Status Transition Flow: AVAILABLE -> RESERVED -> OCCUPIED -> AVAILABLE', { timeout: 15000 }, async () => {
    // AVAILABLE -> RESERVED
    const reserved = await tableService.updateTableStatus(testTable2Id, 'RESERVED');
    expect(reserved.status).toBe('RESERVED');
    const reservedDb = await prisma.table.findUnique({ where: { id: testTable2Id } });
    expect(reservedDb.status).toBe('RESERVED');

    // RESERVED -> OCCUPIED
    const occupied = await tableService.updateTableStatus(testTable2Id, 'OCCUPIED');
    expect(occupied.status).toBe('OCCUPIED');

    // OCCUPIED -> AVAILABLE
    const available = await tableService.updateTableStatus(testTable2Id, 'AVAILABLE');
    expect(available.status).toBe('AVAILABLE');
  });

  it('5. Block deletion of RESERVED Table with 400 Bad Request', async () => {
    await tableService.updateTableStatus(testTable2Id, 'RESERVED');

    await expect(tableService.deleteTable(testTable2Id)).rejects.toMatchObject({
      status: 400,
      message: 'Không thể xóa bàn ăn đang được đặt trước (RESERVED).'
    });

    // Reset status back to AVAILABLE
    await tableService.updateTableStatus(testTable2Id, 'AVAILABLE');
  });

  it('6. Block deletion of OCCUPIED Table or Table with active orders with 400 Bad Request', async () => {
    await tableService.updateTableStatus(testTable2Id, 'OCCUPIED');

    await expect(tableService.deleteTable(testTable2Id)).rejects.toMatchObject({
      status: 400,
      message: 'Không thể xóa bàn ăn đang có khách (OCCUPIED).'
    });

    await tableService.updateTableStatus(testTable2Id, 'AVAILABLE');
  });

  it('7. Delete empty AVAILABLE Table successfully with 200', async () => {
    const tempTable = await tableService.createTable({
      tableName: `Temp Table ${Date.now()}`,
      zone: 'Sân vườn',
      capacity: 2
    });

    const result = await tableService.deleteTable(tempTable.id);
    expect(result).toMatchObject({ id: tempTable.id, message: expect.stringContaining('thành công') });

    const deleted = await prisma.table.findUnique({ where: { id: tempTable.id } });
    expect(deleted).toBeNull();
  });

  it('8. Auto-transition: Order creation for RESERVED table automatically sets status to OCCUPIED in DB', { timeout: 15000 }, async () => {
    // Set testTable1Id to RESERVED
    await tableService.updateTableStatus(testTable1Id, 'RESERVED');
    const checkReserved = await prisma.table.findUnique({ where: { id: testTable1Id } });
    expect(checkReserved.status).toBe('RESERVED');

    // Create Order linked to testTable1Id
    const order = await orderIntake.create(staffUser, {
      orderType: 'IN_STORE',
      paymentMethod: 'CASH',
      tableId: testTable1Id,
      items: [{ productId: testProductId, quantity: 1 }]
    });

    expect(order).toBeDefined();
    testOrderId = order.id;

    // Verify DB state: Table status MUST now be OCCUPIED
    const checkOccupied = await prisma.table.findUnique({ where: { id: testTable1Id } });
    expect(checkOccupied.status).toBe('OCCUPIED');
  });

  it('9. Role-based Authorization semantics check via HTTP', { timeout: 15000 }, async () => {
    // Verify STAFF user structure has roles: ['STAFF']
    expect(staffUser.roles).toContain('STAFF');

    // (a) STAFF calling PATCH /api/v1/tables/:id/status -> 200 OK
    const patchTableRes = await fetch(`${baseUrl}/tables/${testTable2Id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({ status: 'RESERVED' })
    });
    expect(patchTableRes.status).toBe(200);
    const patchData = await patchTableRes.json();
    expect(patchData.success).toBe(true);
    expect(patchData.data.status).toBe('RESERVED');

    // (b) STAFF calling POST /api/v1/tables -> 403 Forbidden
    const postTableRes = await fetch(`${baseUrl}/tables`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({ tableName: 'Forbidden Table', zone: 'Zone', capacity: 4 })
    });
    expect(postTableRes.status).toBe(403);

    // (c) STAFF calling PUT /api/v1/tables/:id -> 403 Forbidden
    const putTableRes = await fetch(`${baseUrl}/tables/${testTable2Id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({ tableName: 'Updated Name' })
    });
    expect(putTableRes.status).toBe(403);

    // (d) STAFF calling DELETE /api/v1/tables/:id -> 403 Forbidden
    const deleteTableRes = await fetch(`${baseUrl}/tables/${testTable2Id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${staffToken}`
      }
    });
    expect(deleteTableRes.status).toBe(403);

    // (e) STAFF calling POST /api/v1/payment-accounts -> 403 Forbidden
    const postPayRes = await fetch(`${baseUrl}/payment-accounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({ type: 'CASH', accountName: 'Staff Account' })
    });
    expect(postPayRes.status).toBe(403);

    // (f) STAFF calling PUT /api/v1/payment-accounts/:id -> 403 Forbidden
    const putPayRes = await fetch(`${baseUrl}/payment-accounts/1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${staffToken}`
      },
      body: JSON.stringify({ accountName: 'Forbidden Edit' })
    });
    expect(putPayRes.status).toBe(403);

    // (g) STAFF calling DELETE /api/v1/payment-accounts/:id -> 403 Forbidden
    const deletePayRes = await fetch(`${baseUrl}/payment-accounts/1`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${staffToken}`
      }
    });
    expect(deletePayRes.status).toBe(403);

    // Clean up testTable2Id status back to AVAILABLE
    await tableService.updateTableStatus(testTable2Id, 'AVAILABLE');
  });

  it('10. Atomic Table Guard: Concurrent order creation on same table (Promise.all)', { timeout: 15000 }, async () => {
    // Ensure testTable2Id is AVAILABLE
    await tableService.updateTableStatus(testTable2Id, 'AVAILABLE');

    // Fire 2 concurrent order creation requests on testTable2Id
    const results = await Promise.allSettled([
      orderIntake.create(staffUser, {
        orderType: 'IN_STORE',
        paymentMethod: 'CASH',
        tableId: testTable2Id,
        items: [{ productId: testProductId, quantity: 1 }]
      }),
      orderIntake.create(staffUser, {
        orderType: 'IN_STORE',
        paymentMethod: 'CASH',
        tableId: testTable2Id,
        items: [{ productId: testProductId, quantity: 1 }]
      })
    ]);

    const fulfilled = results.filter(r => r.status === 'fulfilled');
    const rejected = results.filter(r => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    expect(rejected[0].reason).toMatchObject({
      status: 400,
      message: expect.stringContaining('hiện đang có khách')
    });

    // Cleanup created order ID if needed
    const createdOrder = fulfilled[0].value;
    if (createdOrder?.id) {
      await prisma.orderItem.deleteMany({ where: { orderId: createdOrder.id } });
      await prisma.payment.deleteMany({ where: { orderId: createdOrder.id } });
      await prisma.cashTransaction.deleteMany({ where: { orderId: testTable2Id } });
      await prisma.orderStatusHistory.deleteMany({ where: { orderId: createdOrder.id } });
      await prisma.order.deleteMany({ where: { id: createdOrder.id } });
    }

    // Verify DB state: Table status MUST be OCCUPIED
    const finalTable = await prisma.table.findUnique({ where: { id: testTable2Id } });
    expect(finalTable.status).toBe('OCCUPIED');

    // Reset table status to AVAILABLE
    await tableService.updateTableStatus(testTable2Id, 'AVAILABLE');
  });
  it('11. Counter takeaway: STAFF creates IN_STORE CASH Order without a table and leaves all tables unchanged', { timeout: 20000 }, async () => {
    const tableIds = [testTable1Id, testTable2Id];
    const tablesBefore = await prisma.table.findMany({
      where: { id: { in: tableIds } },
      select: { id: true, status: true },
      orderBy: { id: 'asc' }
    });

    const createRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`
      },
      body: JSON.stringify({
        orderType: 'IN_STORE',
        tableId: null,
        paymentMethod: 'CASH',
        items: [{ productId: testProductId, quantity: 1 }]
      })
    });

    expect(createRes.status).toBe(201);
    const createBody = await createRes.json();
    expect(createBody).toMatchObject({
      success: true,
      data: {
        orderType: 'IN_STORE',
        status: 'COMPLETED',
        tableId: null,
        fulfillmentType: null,
        addressId: null
      }
    });
    counterOrderId = createBody.data.id;

    const payment = await prisma.payment.findFirst({ where: { orderId: counterOrderId } });
    expect(payment).toMatchObject({ method: 'CASH', status: 'COMPLETED' });

    const tablesAfter = await prisma.table.findMany({
      where: { id: { in: tableIds } },
      select: { id: true, status: true },
      orderBy: { id: 'asc' }
    });
    expect(tablesAfter).toEqual(tablesBefore);

    const listRes = await fetch(`${baseUrl}/orders?search=${createBody.data.orderCode}`, {
      headers: { Authorization: `Bearer ${staffToken}` }
    });
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.data.some(order => order.id === counterOrderId)).toBe(true);
  });

  it('12. Static QR accounts bind MOMO/VNPAY Payments and complete manually', { timeout: 30000 }, async () => {
    const activeBefore = await prisma.paymentAccount.findMany({
      where: { type: { in: ['MOMO', 'VNPAY'] }, isActive: true },
      select: { id: true, type: true }
    });
    expect(activeBefore, 'MOMO/VNPAY active fixture state changed; stop before mutation').toEqual([]);

    const fixturePrefix = 'S11-QR-' + Date.now();
    const activateWithOneWinner = async (type, phoneBase) => {
      const accounts = await Promise.all([
        paymentAccountService.createPaymentAccount({
          type,
          accountName: fixturePrefix + '-' + type + '-A',
          accountNumber: phoneBase,
          qrImageUrl: '/qr/' + fixturePrefix.toLowerCase() + '-' + type.toLowerCase() + '-a.png',
          isActive: false
        }),
        paymentAccountService.createPaymentAccount({
          type,
          accountName: fixturePrefix + '-' + type + '-B',
          accountNumber: '1' + phoneBase.slice(1),
          qrImageUrl: '/qr/' + fixturePrefix.toLowerCase() + '-' + type.toLowerCase() + '-b.png',
          isActive: false
        })
      ]);
      accounts.forEach(account => qrAccountIds.push(account.id));

      const activationResults = await Promise.allSettled(accounts.map(account =>
        prisma.paymentAccount.update({ where: { id: account.id }, data: { isActive: true } })
      ));
      const fulfilled = activationResults.filter(result => result.status === 'fulfilled');
      const rejected = activationResults.filter(result => result.status === 'rejected');
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      const activeAccounts = await prisma.paymentAccount.findMany({
        where: { id: { in: accounts.map(account => account.id) }, isActive: true }
      });
      expect(activeAccounts).toHaveLength(1);
      expect(activeAccounts[0].id).toBe(fulfilled[0].value.id);
      return activeAccounts[0];
    };

    const activeMomo = await activateWithOneWinner('MOMO', '0901234567');
    const activeVnpay = await activateWithOneWinner('VNPAY', '0921234567');

    for (const [method, account] of [['MOMO', activeMomo], ['VNPAY', activeVnpay]]) {
      const order = await orderIntake.create(staffUser, {
        orderType: 'IN_STORE', tableId: null, paymentMethod: method,
        paymentAccountId: account.id, items: [{ productId: testProductId, quantity: 1 }]
      });
      qrOrderIds.push(order.id);
      const pending = await prisma.payment.findUnique({ where: { orderId: order.id } });
      expect(pending).toMatchObject({ method, status: 'PENDING', paymentAccountId: account.id });

      await orderIntake.transition(order.id, 'COMPLETED', staffUser.id);
      const completed = await prisma.payment.findUnique({ where: { orderId: order.id } });
      expect(completed.status).toBe('COMPLETED');

      await expect(paymentAccountService.updatePaymentAccount(account.id, { accountName: 'Changed' }))
        .rejects.toMatchObject({ status: 409 });
      await expect(paymentAccountService.deletePaymentAccount(account.id))
        .rejects.toMatchObject({ status: 409 });
    }
  });
});
