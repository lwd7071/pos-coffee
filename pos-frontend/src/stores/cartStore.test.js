import { describe, it, expect, beforeEach } from 'vitest';

// Mock localStorage and window globally
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    },
    removeItem: (key) => {
      delete store[key];
    },
  };
})();

global.localStorage = localStorageMock;
global.window = {
  localStorage: localStorageMock,
};

describe('cartStore', () => {
  beforeEach(async () => {
    localStorage.clear();
    // Reset store state by importing and calling clear/reset if possible, or re-importing
    const { useCartStore } = await import('./cartStore.js');
    useCartStore.setState({
      activeTableId: null,
      carts: {},
    });
  });

  it('should initialize with null activeTableId and empty carts', async () => {
    const { useCartStore } = await import('./cartStore.js');
    const state = useCartStore.getState();
    expect(state.activeTableId).toBeNull();
    expect(state.carts).toEqual({});
  });

  it('should set activeTableId and initialize empty cart for that table', async () => {
    const { useCartStore } = await import('./cartStore.js');
    useCartStore.getState().setTable(1);
    const state = useCartStore.getState();
    expect(state.activeTableId).toBe(1);
    expect(state.carts[1]).toEqual({
      items: [],
      couponCode: null,
      discountAmount: 0,
    });
  });

  it('should add items to the active table cart and increment quantity if duplicate', async () => {
    const { useCartStore } = await import('./cartStore.js');
    useCartStore.getState().setTable(1);

    const product1 = { id: 101, name: 'Cà phê đen đá', price: 25000 };
    const product2 = { id: 102, name: 'Bánh mì bơ tỏi', price: 18000 };

    // Add first item
    useCartStore.getState().addItem(product1);
    let state = useCartStore.getState();
    expect(state.carts[1].items).toHaveLength(1);
    expect(state.carts[1].items[0]).toEqual({
      productId: 101,
      name: 'Cà phê đen đá',
      price: 25000,
      quantity: 1,
      notes: '',
    });

    // Add same item again -> quantity should become 2
    useCartStore.getState().addItem(product1);
    state = useCartStore.getState();
    expect(state.carts[1].items).toHaveLength(1);
    expect(state.carts[1].items[0].quantity).toBe(2);

    // Add different item
    useCartStore.getState().addItem(product2);
    state = useCartStore.getState();
    expect(state.carts[1].items).toHaveLength(2);
    expect(state.carts[1].items[1].productId).toBe(102);
  });

  it('should remove items from the active table cart', async () => {
    const { useCartStore } = await import('./cartStore.js');
    useCartStore.getState().setTable(1);

    const product = { id: 101, name: 'Cà phê đen đá', price: 25000 };
    useCartStore.getState().addItem(product);
    useCartStore.getState().removeItem(101);

    const state = useCartStore.getState();
    expect(state.carts[1].items).toHaveLength(0);
  });

  it('should update quantity of items in active table cart, and remove if <= 0', async () => {
    const { useCartStore } = await import('./cartStore.js');
    useCartStore.getState().setTable(1);

    const product = { id: 101, name: 'Cà phê đen đá', price: 25000 };
    useCartStore.getState().addItem(product);

    // Update to 5
    useCartStore.getState().updateQuantity(101, 5);
    let state = useCartStore.getState();
    expect(state.carts[1].items[0].quantity).toBe(5);

    // Update to 0 -> should remove item
    useCartStore.getState().updateQuantity(101, 0);
    state = useCartStore.getState();
    expect(state.carts[1].items).toHaveLength(0);
  });

  it('should apply coupon and clear cart correctly', async () => {
    const { useCartStore } = await import('./cartStore.js');
    useCartStore.getState().setTable(1);

    // Apply coupon
    useCartStore.getState().applyCoupon({ code: 'WELCOME10', discountAmount: 5000 });
    let state = useCartStore.getState();
    expect(state.carts[1].couponCode).toBe('WELCOME10');
    expect(state.carts[1].discountAmount).toBe(5000);

    // Clear cart
    useCartStore.getState().clearCart();
    state = useCartStore.getState();
    expect(state.carts[1]).toEqual({
      items: [],
      couponCode: null,
      discountAmount: 0,
    });
  });

  it('should preserve separate cart states for separate tables', async () => {
    const { useCartStore } = await import('./cartStore.js');
    
    // Set table 1 and add item
    useCartStore.getState().setTable(1);
    useCartStore.getState().addItem({ id: 101, name: 'Cà phê đen đá', price: 25000 });

    // Switch to table 2 and add another item
    useCartStore.getState().setTable(2);
    useCartStore.getState().addItem({ id: 102, name: 'Bạc xỉu', price: 32000 });

    // Switch back to table 1 and verify its item exists
    useCartStore.getState().setTable(1);
    let state = useCartStore.getState();
    expect(state.carts[1].items).toHaveLength(1);
    expect(state.carts[1].items[0].productId).toBe(101);

    // Verify table 2 cart is preserved
    expect(state.carts[2].items).toHaveLength(1);
    expect(state.carts[2].items[0].productId).toBe(102);
  });

  it('should preserve a counter cart separately and clear only that cart', async () => {
    const { useCartStore } = await import('./cartStore.js');

    useCartStore.getState().setTable(1);
    useCartStore.getState().addItem({ id: 101, name: 'Table item', price: 25000 });

    useCartStore.getState().setTable('counter');
    useCartStore.getState().addItem({ id: 102, name: 'Counter item', price: 32000 });
    useCartStore.getState().clearCart('counter');

    const state = useCartStore.getState();
    expect(state.activeTableId).toBe('counter');
    expect(state.carts.counter.items).toEqual([]);
    expect(state.carts[1].items).toEqual([
      expect.objectContaining({ productId: 101 }),
    ]);
  });
  it('should persist and restore the counter cart from localStorage', async () => {
    const { useCartStore } = await import('./cartStore.js');
    useCartStore.getState().setTable('counter');
    useCartStore.getState().addItem({ id: 103, name: 'Persisted counter item', price: 45000 });

    const persisted = localStorage.getItem('pos-cart-storage');
    expect(JSON.parse(persisted).state.carts.counter.items[0].productId).toBe(103);

    useCartStore.setState({ activeTableId: null, carts: {} });
    localStorage.setItem('pos-cart-storage', persisted);
    await useCartStore.persist.rehydrate();

    expect(useCartStore.getState().activeTableId).toBe('counter');
    expect(useCartStore.getState().carts.counter.items[0].productId).toBe(103);
  });

});
