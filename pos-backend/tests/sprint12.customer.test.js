import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import prisma from '../src/config/prisma.js';

describe('Sprint 12 Customer Flow & Security Audit Test Suite', () => {
  let server = null;
  let baseUrl = '';
  let userAToken = '';
  let userBToken = '';
  let userAId = null;
  let userBId = null;

  let testCategoryId = null;
  let testProductId = null;
  let testAddressId = null;
  let orderAId = null;
  let orderBId = null;
  let onlineOrderId = null;
  let bankingPaymentAccountId = null;
  let ownsBankingPaymentAccount = false;

  beforeAll(async () => {
    // Start HTTP server on dynamic port
    server = app.listen(0);
    const port = server.address().port;
    baseUrl = `http://localhost:${port}/api/v1`;

    const roleUser = await prisma.role.findFirst({ where: { name: 'USER' } });
    const targetRoleId = roleUser ? roleUser.id : 3;

    // Create User A
    const userA = await prisma.user.create({
      data: {
        name: `Customer A ${Date.now()}`,
        email: `customera_${Date.now()}@test.com`,
        passwordHash: 'hashed_pw',
        phone: '0901234567',
        roles: { create: { roleId: targetRoleId } }
      }
    });
    userAId = userA.id;

    // Create User B
    const userB = await prisma.user.create({
      data: {
        name: `Customer B ${Date.now()}`,
        email: `customerb_${Date.now()}@test.com`,
        passwordHash: 'hashed_pw',
        phone: '0907654321',
        roles: { create: { roleId: targetRoleId } }
      }
    });
    userBId = userB.id;

    const secret = process.env.JWT_SECRET || 'pos_super_secret_key_2026';
    userAToken = jwt.sign({ userId: userAId }, secret, { expiresIn: '1h' });
    userBToken = jwt.sign({ userId: userBId }, secret, { expiresIn: '1h' });

    // Create Category & Product
    const category = await prisma.category.create({
      data: { name: `Sprint 12 Cat ${Date.now()}` }
    });
    testCategoryId = category.id;

    const product = await prisma.product.create({
      data: {
        categoryId: testCategoryId,
        name: `Sprint 12 Coffee ${Date.now()}`,
        price: 45000,
        status: 'ACTIVE'
      }
    });
    testProductId = product.id;

    // Create Address for User A
    const address = await prisma.address.create({
      data: {
        userId: userAId,
        receiverName: 'Nguyen Van A',
        receiverPhone: '0901234567',
        province: 'TP HCM',
        district: 'Quận 1',
        ward: 'Phường Bến Nghé',
        addressDetail: '123 Nguyễn Huệ',
        isDefault: true
      }
    });
    testAddressId = address.id;

    let bankingAccount = await prisma.paymentAccount.findFirst({
      where: {
        type: 'BANKING',
        isActive: true,
        qrImageUrl: { not: null },
      },
      orderBy: { id: 'asc' },
    });
    if (!bankingAccount) {
      bankingAccount = await prisma.paymentAccount.create({
        data: {
          type: 'BANKING',
          accountName: 'Sprint 12 Test Account',
          accountNumber: 'SPRINT12-' + Date.now(),
          bankName: 'Test Bank',
          qrImageUrl: '/uploads/payment-accounts/sprint12-test-qr.png',
          isActive: true,
        },
      });
      ownsBankingPaymentAccount = true;
    }
    bankingPaymentAccountId = bankingAccount.id;

    // Create existing order for User A
    const orderA = await prisma.order.create({
      data: {
        orderCode: `ORD-A-${Date.now()}`,
        customerId: userAId,
        orderType: 'ONLINE',
        fulfillmentType: 'DELIVERY',
        status: 'PENDING',
        subtotal: 45000,
        total: 45000,
        addressId: testAddressId
      }
    });
    orderAId = orderA.id;

    // Create existing order for User B
    const orderB = await prisma.order.create({
      data: {
        orderCode: `ORD-B-${Date.now()}`,
        customerId: userBId,
        orderType: 'ONLINE',
        fulfillmentType: 'TAKEAWAY',
        status: 'PENDING',
        subtotal: 45000,
        total: 45000
      }
    });
    orderBId = orderB.id;
  });

  afterAll(async () => {
    // Cleanup fixtures
    if (onlineOrderId) {
      await prisma.orderItem.deleteMany({ where: { orderId: onlineOrderId } });
      await prisma.payment.deleteMany({ where: { orderId: onlineOrderId } });
      await prisma.orderStatusHistory.deleteMany({ where: { orderId: onlineOrderId } });
      await prisma.order.deleteMany({ where: { id: onlineOrderId } });
    }
    if (ownsBankingPaymentAccount && bankingPaymentAccountId) {
      await prisma.paymentAccount.deleteMany({ where: { id: bankingPaymentAccountId } });
    }
    if (orderAId) {
      await prisma.order.deleteMany({ where: { id: orderAId } });
    }
    if (orderBId) {
      await prisma.order.deleteMany({ where: { id: orderBId } });
    }
    if (testAddressId) {
      await prisma.address.deleteMany({ where: { id: testAddressId } });
    }
    if (testProductId) {
      await prisma.product.deleteMany({ where: { id: testProductId } });
    }
    if (testCategoryId) {
      await prisma.category.deleteMany({ where: { id: testCategoryId } });
    }
    if (userAId) {
      await prisma.userRole.deleteMany({ where: { userId: userAId } });
      await prisma.user.deleteMany({ where: { id: userAId } });
    }
    if (userBId) {
      await prisma.userRole.deleteMany({ where: { userId: userBId } });
      await prisma.user.deleteMany({ where: { id: userBId } });
    }

    if (server) {
      server.close();
    }
  });

  it('1. Public Menu Access & Security Audit: GET /products returns 200 OK without ingredients/cost leakage', async () => {
    const res = await fetch(`${baseUrl}/products`);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);

    // Detail check on single product
    const detailRes = await fetch(`${baseUrl}/products/${testProductId}`);
    expect(detailRes.status).toBe(200);
    const detailBody = await detailRes.json();
    expect(detailBody.success).toBe(true);
    expect(detailBody.data.id).toBe(testProductId);

    // Security assertion: Must NOT leak internal ingredients or costPerUnit
    expect(detailBody.data.productIngredients).toBeUndefined();
    expect(detailBody.data.costPerUnit).toBeUndefined();
  });

  it('2. Customer Order Isolation: GET /orders as USER returns 200 OK filtered to customerId ONLY', async () => {
    const res = await fetch(`${baseUrl}/orders`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    const orders = body.data;
    expect(Array.isArray(orders)).toBe(true);

    // Assert every order belongs to User A, and User B's order is NOT returned
    const customerIds = orders.map(o => o.customerId);
    expect(customerIds.every(id => id === userAId)).toBe(true);
    expect(orders.some(o => o.id === orderBId)).toBe(false);
  });

  it('3. ONLINE Order with BANKING Payment: POST /orders succeeds with 201 Created and BANKING payment', async () => {
    const payload = {
      orderType: 'ONLINE',
      fulfillmentType: 'DELIVERY',
      addressId: testAddressId,
      paymentMethod: 'BANKING',
      paymentAccountId: bankingPaymentAccountId,
      items: [
        { productId: testProductId, quantity: 2, notes: 'Ít đá, 50% đường' }
      ]
    };

    const res = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`
      },
      body: JSON.stringify(payload)
    });

    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.success).toBe(true);
    expect(body.data.orderType).toBe('ONLINE');
    expect(body.data.customerId).toBe(userAId);
    expect(body.data.addressId).toBe(testAddressId);

    onlineOrderId = body.data.id;

    // Verify Payment record was created with BANKING method
    const payment = await prisma.payment.findFirst({ where: { orderId: onlineOrderId } });
    expect(payment).toBeDefined();
    expect(payment.method).toBe('BANKING');
    expect(payment.paymentAccountId).toBe(bankingPaymentAccountId);
    expect(payment.status).toBe('PENDING');
  });

  it('4. Address Management CRUD: Full cycle GET/POST/PUT/DELETE /addresses for USER', async () => {
    // 4a. POST /addresses
    const createRes = await fetch(`${baseUrl}/addresses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`
      },
      body: JSON.stringify({
        receiverName: 'User B Receiver',
        receiverPhone: '0988888888',
        province: 'Hà Nội',
        district: 'Cầu Giấy',
        ward: 'Dịch Vọng',
        addressDetail: '100 Xuân Thủy',
        isDefault: true
      })
    });
    expect(createRes.status).toBe(201);
    const createBody = await createRes.json();
    const addressId = createBody.data.id;
    expect(createBody.data.isDefault).toBe(true);

    // 4b. GET /addresses
    const getRes = await fetch(`${baseUrl}/addresses`, {
      headers: { Authorization: `Bearer ${userBToken}` }
    });
    expect(getRes.status).toBe(200);
    const getBody = await getRes.json();
    expect(getBody.data.length).toBeGreaterThanOrEqual(1);

    // 4c. PUT /addresses/:id
    const putRes = await fetch(`${baseUrl}/addresses/${addressId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`
      },
      body: JSON.stringify({
        receiverName: 'User B Receiver Updated',
        addressDetail: '200 Xuân Thủy Updated'
      })
    });
    expect(putRes.status).toBe(200);

    // 4d. DELETE /addresses/:id
    const deleteRes = await fetch(`${baseUrl}/addresses/${addressId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userBToken}` }
    });
    expect(deleteRes.status).toBe(200);
  });
});
