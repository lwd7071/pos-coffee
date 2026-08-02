import { beforeEach, describe, expect, it, vi } from 'vitest';

const createStorage = () => {
  let values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    clear: () => {
      values = new Map();
    },
  };
};

describe('customer cart persistence', () => {
  beforeEach(() => {
    vi.resetModules();
    globalThis.localStorage = createStorage();
    globalThis.window = { localStorage: globalThis.localStorage };
  });

  it('migrates an unversioned pickup cart without trusting stale pricing state', async () => {
    localStorage.setItem('customer-cart-storage', JSON.stringify({
      state: {
        items: [{
          productId: 7,
          name: 'Cold brew',
          price: 45000,
          quantity: 2,
          notes: '',
        }],
        deliveryType: 'PICKUP',
        selectedAddressId: 99,
        couponCode: 'OLD50',
        discountAmount: 50000,
        paymentMethod: 'CARD',
        notes: null,
      },
      version: 0,
    }));

    const { useCustomerCartStore } = await import('./customerCartStore.js');

    expect(useCustomerCartStore.getState()).toMatchObject({
      deliveryType: 'TAKEAWAY',
      selectedAddressId: null,
      couponCode: null,
      discountAmount: 0,
      paymentMethod: 'CASH',
      notes: '',
      items: [expect.objectContaining({
        productId: 7,
        quantity: 2,
      })],
    });
  });
  it('preserves a static QR wallet method while migrating to version three', async () => {
    localStorage.setItem('customer-cart-storage', JSON.stringify({
      state: { items: [], deliveryType: 'TAKEAWAY', paymentMethod: 'MOMO' },
      version: 2,
    }));

    const { useCustomerCartStore } = await import('./customerCartStore.js');

    expect(useCustomerCartStore.getState().paymentMethod).toBe('MOMO');
  });

  it('preserves BANKING while migrating a version-one cart', async () => {
    localStorage.setItem('customer-cart-storage', JSON.stringify({
      state: { items: [], deliveryType: 'DELIVERY', paymentMethod: 'BANKING' },
      version: 1,
    }));

    const { useCustomerCartStore } = await import('./customerCartStore.js');

    expect(useCustomerCartStore.getState().paymentMethod).toBe('BANKING');
  });

});
