import { createContext, useContext, useEffect, useState } from "react";
import { AppContext } from "./AppContext";
import {
  getCartApi,
  addToCartApi,
  updateCartApi,
  removeCartApi,
  clearCartApi,
} from "../components/Cart/cart.api";

const CartContext = createContext();

const isValidCartItem = (item) =>
  Boolean(item?.storyId?._id && item?.planId?._id) &&
  Number(item?.quantity) > 0;

const normalizeCart = (items = []) => items.filter(isValidCartItem);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useContext(AppContext);

  const fetchCart = async () => {
    try {
      setLoading(true);
      const res = await getCartApi();
      setCart(normalizeCart(res?.data?.cart));
    } catch (error) {
      console.error("Failed to fetch cart:", error);
      setCart([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    } else {
      setCart([]);
      setLoading(false);
    }
  }, [isAuthenticated]);

  const addToCart = async (payload) => {
    await addToCartApi(payload);
    await fetchCart();
  };

  const updateQuantity = async (storyId, planId, quantity) => {
    await updateCartApi({ storyId, planId, quantity });
    await fetchCart();
  };

  const removeItem = async (storyId, planId) => {
    await removeCartApi({ storyId, planId });
    await fetchCart();
  };

  const clearCart = async () => {
    await clearCartApi();
    setCart([]);
  };

  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);

  const totalPrice = cart.reduce(
    (sum, i) => sum + (Number(i.planId?.price) || 0) * i.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        totalItems,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
