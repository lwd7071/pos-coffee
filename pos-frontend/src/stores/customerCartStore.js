import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useCustomerCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      deliveryType: 'DELIVERY', // 'DELIVERY' | 'TAKEAWAY'
      selectedAddressId: null,
      couponCode: null,
      discountAmount: 0,
      paymentMethod: 'CASH', // CASH | BANKING | MOMO | VNPAY
      notes: '',

      addItem: (product, quantity = 1, notes = '') => {
        const { items } = get();
        const existingIndex = items.findIndex(
          (item) => item.productId === product.id && (item.notes || '') === (notes || '')
        );

        let updatedItems = [...items];
        if (existingIndex > -1) {
          updatedItems[existingIndex] = {
            ...updatedItems[existingIndex],
            quantity: updatedItems[existingIndex].quantity + quantity,
          };
        } else {
          updatedItems.push({
            productId: product.id,
            name: product.name,
            price: Number(product.price),
            imageUrl: product.imageUrl || null,
            quantity,
            notes: notes || '',
          });
        }

        set({ items: updatedItems });
      },

      removeItem: (productId, notes = '') => {
        const { items } = get();
        const updatedItems = items.filter(
          (item) => !(item.productId === productId && (item.notes || '') === (notes || ''))
        );
        set({ items: updatedItems });
      },

      updateQuantity: (productId, quantity, notes = '') => {
        const { items } = get();
        if (quantity <= 0) {
          get().removeItem(productId, notes);
          return;
        }

        const updatedItems = items.map((item) => {
          if (item.productId === productId && (item.notes || '') === (notes || '')) {
            return { ...item, quantity };
          }
          return item;
        });

        set({ items: updatedItems });
      },

      setDeliveryType: (type) => {
        set({ deliveryType: type });
      },

      setSelectedAddressId: (addressId) => {
        set({ selectedAddressId: addressId });
      },

      applyCoupon: ({ code, discountAmount }) => {
        set({
          couponCode: code,
          discountAmount: Number(discountAmount) || 0,
        });
      },

      removeCoupon: () => {
        set({
          couponCode: null,
          discountAmount: 0,
        });
      },

      setPaymentMethod: (method) => {
        set({ paymentMethod: method });
      },

      setNotes: (notes) => {
        set({ notes });
      },

      clearCart: () => {
        set({
          items: [],
          couponCode: null,
          discountAmount: 0,
          notes: '',
        });
      },

      getSubtotal: () => {
        const { items } = get();
        return items.reduce((acc, item) => acc + Number(item.price) * item.quantity, 0);
      },

      getTotal: () => {
        const subtotal = get().getSubtotal();
        const discount = get().discountAmount || 0;
        return Math.max(0, subtotal - discount);
      },

      getTotalCount: () => {
        const { items } = get();
        return items.reduce((acc, item) => acc + item.quantity, 0);
      },
    }),
    {
      name: 'customer-cart-storage',
      version: 3,
      migrate: (persistedState) => {
        const state = persistedState && typeof persistedState === 'object'
          ? persistedState
          : {};
        const deliveryType = state.deliveryType === 'TAKEAWAY' ||
          state.deliveryType === 'PICKUP'
          ? 'TAKEAWAY'
          : 'DELIVERY';
        const paymentMethod = ['CASH', 'BANKING', 'MOMO', 'VNPAY']
          .includes(state.paymentMethod)
          ? state.paymentMethod
          : 'CASH';

        return {
          ...state,
          items: Array.isArray(state.items) ? state.items : [],
          deliveryType,
          selectedAddressId: deliveryType === 'DELIVERY'
            ? state.selectedAddressId ?? null
            : null,
          couponCode: null,
          discountAmount: 0,
          paymentMethod,
          notes: typeof state.notes === 'string' ? state.notes : '',
        };
      },
    }
  )
);
