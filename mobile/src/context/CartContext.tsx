import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient, extractErrorMessage } from '../services/apiClient';
import { Cart } from '../types';
import { useAuth } from './AuthContext';

interface CartContextValue {
  cart: Cart;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const EMPTY_CART: Cart = { id: '', items: [], subtotal: 0, totalItems: 0 };

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user || user.role !== 'user') {
      setCart(EMPTY_CART);
      return;
    }
    try {
      setLoading(true);
      const res = await apiClient.get<{ cart: Cart }>('/cart');
      setCart(res.data.cart);
    } catch {
      // Keep existing cart on transient failure
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(async (productId: string, quantity = 1) => {
    try {
      const res = await apiClient.post<{ cart: Cart }>('/cart/items', {
        productId,
        quantity,
      });
      setCart(res.data.cart);
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Could not add item to cart'));
    }
  }, []);

  const updateQuantity = useCallback(async (productId: string, quantity: number) => {
    try {
      const res = await apiClient.put<{ cart: Cart }>(`/cart/items/${productId}`, {
        quantity,
      });
      setCart(res.data.cart);
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Could not update quantity'));
    }
  }, []);

  const removeFromCart = useCallback(async (productId: string) => {
    try {
      const res = await apiClient.delete<{ cart: Cart }>(`/cart/items/${productId}`);
      setCart(res.data.cart);
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Could not remove item'));
    }
  }, []);

  const clearCart = useCallback(async () => {
    try {
      const res = await apiClient.delete<{ cart: Cart }>('/cart');
      setCart(res.data.cart);
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Could not clear cart'));
    }
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
