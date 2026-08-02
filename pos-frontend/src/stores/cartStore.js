import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useCartStore = create(
  persist(
    (set, get) => ({
      activeTableId: null,
      carts: {},

      setTable: (tableId) => {
        const currentCarts = get().carts;
        const updatedCarts = { ...currentCarts };
        if (!updatedCarts[tableId]) {
          updatedCarts[tableId] = {
            items: [],
            couponCode: null,
            discountAmount: 0,
          };
        }
        set({
          activeTableId: tableId,
          carts: updatedCarts,
        });
      },

      addItem: (product) => {
        const { activeTableId, carts } = get();
        if (!activeTableId) return;

        const currentCart = carts[activeTableId] || {
          items: [],
          couponCode: null,
          discountAmount: 0,
        };

        const existingItemIndex = currentCart.items.findIndex(
          (item) => item.productId === product.id
        );

        let updatedItems = [...currentCart.items];

        if (existingItemIndex > -1) {
          // Increment quantity
          const existingItem = updatedItems[existingItemIndex];
          updatedItems[existingItemIndex] = {
            ...existingItem,
            quantity: existingItem.quantity + 1,
          };
        } else {
          // Add new item
          updatedItems.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
            notes: '',
          });
        }

        const updatedCarts = {
          ...carts,
          [activeTableId]: {
            ...currentCart,
            items: updatedItems,
          },
        };

        set({ carts: updatedCarts });
      },

      removeItem: (productId) => {
        const { activeTableId, carts } = get();
        if (!activeTableId) return;

        const currentCart = carts[activeTableId];
        if (!currentCart) return;

        const updatedItems = currentCart.items.filter(
          (item) => item.productId !== productId
        );

        const updatedCarts = {
          ...carts,
          [activeTableId]: {
            ...currentCart,
            items: updatedItems,
          },
        };

        set({ carts: updatedCarts });
      },

      updateQuantity: (productId, qty) => {
        const { activeTableId, carts } = get();
        if (!activeTableId) return;

        const currentCart = carts[activeTableId];
        if (!currentCart) return;

        let updatedItems;
        if (qty <= 0) {
          // Remove item if quantity <= 0
          updatedItems = currentCart.items.filter(
            (item) => item.productId !== productId
          );
        } else {
          updatedItems = currentCart.items.map((item) => {
            if (item.productId === productId) {
              return { ...item, quantity: qty };
            }
            return item;
          });
        }

        const updatedCarts = {
          ...carts,
          [activeTableId]: {
            ...currentCart,
            items: updatedItems,
          },
        };

        set({ carts: updatedCarts });
      },

      applyCoupon: ({ code, discountAmount }) => {
        const { activeTableId, carts } = get();
        if (!activeTableId) return;

        const currentCart = carts[activeTableId] || {
          items: [],
          couponCode: null,
          discountAmount: 0,
        };

        const updatedCarts = {
          ...carts,
          [activeTableId]: {
            ...currentCart,
            couponCode: code,
            discountAmount: discountAmount,
          },
        };

        set({ carts: updatedCarts });
      },

      clearCart: (tableId) => {
        const { activeTableId, carts } = get();
        const targetTableId = tableId ?? activeTableId;
        if (!targetTableId) return;

        const updatedCarts = {
          ...carts,
          [targetTableId]: {
            items: [],
            couponCode: null,
            discountAmount: 0,
          },
        };

        set({ carts: updatedCarts });
      },
    }),
    {
      name: 'pos-cart-storage',
    }
  )
);
