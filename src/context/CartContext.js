import React, { createContext, useContext, useState, useCallback } from 'react';
import { getCart, addToCart, updateCartItem, removeCartItem, createOrder } from '../services/api';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    setCartLoading(true);
    try {
      const res = await getCart();
      setCartItems(res.data?.items || res.data || []);
    } catch (e) {
      console.error('Fetch cart error:', e);
      setCartItems([]);
    } finally {
      setCartLoading(false);
    }
  }, []);

  const addItem = async (item) => {
    try {
      await addToCart(item);
      await fetchCart();
    } catch (e) {
      console.error('Add to cart error:', e);
      throw e;
    }
  };

  const updateItem = async (itemId, data) => {
    try {
      await updateCartItem(itemId, data);
      await fetchCart();
    } catch (e) {
      console.error('Update cart error:', e);
      throw e;
    }
  };

  const removeItem = async (itemId) => {
    try {
      await removeCartItem(itemId);
      await fetchCart();
    } catch (e) {
      console.error('Remove cart error:', e);
      throw e;
    }
  };

  const checkout = async () => {
    const res = await createOrder({ items: cartItems });
    setCartItems([]);
    return res.data;
  };

  const total = cartItems.reduce((sum, item) => {
    const price = item.price || item.menuItem?.price || 0;
    const qty = item.quantity || 1;
    return sum + price * qty;
  }, 0);

  const itemCount = cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0);

  return (
    <CartContext.Provider value={{
      cartItems, cartLoading, total, itemCount,
      fetchCart, addItem, updateItem, removeItem, checkout
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
