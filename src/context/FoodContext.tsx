import React, { createContext, useContext, useState, useEffect } from 'react';
import { ProductItem, PRODUCTS, PAIRINGS } from '../data/products.ts';
import { CartItem, calculateOrderBreakdown, PriceBreakdown } from '../utils/pricing.ts';

export interface ConfirmedOrder {
  id: string;
  customerName: string;
  mobile: string;
  orderType: 'delivery' | 'pickup';
  address?: string;
  specialInstructions?: string;
  paymentMethod?: 'cod' | 'upi';
  paymentStatus?: 'paid' | 'pending';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  finalTotal: number;
  promoCode?: string;
  status: 'received' | 'preparing' | 'out_for_delivery' | 'delivered';
  createdAt: string;
  estimatedDeliveryMinutes: number;
}

interface FoodContextType {
  products: ProductItem[];
  cart: CartItem[];
  favorites: string[];
  promoCode: string;
  orderType: 'delivery' | 'pickup';
  isCartOpen: boolean;
  isWishlistOpen: boolean;
  isMenuDrawerOpen: boolean;
  isSearchOpen: boolean;
  activeOrder: ConfirmedOrder | null;
  pricing: PriceBreakdown;
  selectedCategory: string;
  searchQuery: string;
  // actions
  addToCart: (product: ProductItem | { id: string; name: string; price: number; image?: string }, quantity?: number, variant?: string, addons?: { name: string; price: number }[]) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, newQuantity: number) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  setPromoCode: (code: string) => void;
  setOrderType: (type: 'delivery' | 'pickup') => void;
  setIsCartOpen: (open: boolean) => void;
  setIsWishlistOpen: (open: boolean) => void;
  setIsMenuDrawerOpen: (open: boolean) => void;
  setIsSearchOpen: (open: boolean) => void;
  setActiveOrder: (order: ConfirmedOrder | null) => void;
  setSelectedCategory: (cat: string) => void;
  setSearchQuery: (query: string) => void;
  notification: string | null;
  showNotification: (msg: string) => void;
}

const FoodContext = createContext<FoodContextType | undefined>(undefined);

export const FoodProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products] = useState<ProductItem[]>(PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('fresh_bites_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('fresh_bites_favs');
      return saved ? JSON.parse(saved) : ['samosa', 'loaded-nachos', 'paneer-tikka-burger'];
    } catch {
      return ['samosa', 'loaded-nachos', 'paneer-tikka-burger'];
    }
  });

  const [promoCode, setPromoCode] = useState<string>('');
  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState<ConfirmedOrder | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All Items');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('fresh_bites_cart', JSON.stringify(cart));
    } catch {
      // storage quota or incognito
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('fresh_bites_favs', JSON.stringify(favorites));
    } catch {
      // storage quota
    }
  }, [favorites]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const addToCart = (
    product: ProductItem | { id: string; name: string; price: number; image?: string },
    quantity = 1,
    variant?: string,
    addons?: { name: string; price: number }[]
  ) => {
    setCart((prev) => {
      // composite ID for item + variant + addons
      const addonKey = addons?.map((a) => a.name).sort().join(',') || '';
      const uniqueId = `${product.id}${variant ? `-${variant}` : ''}${addonKey ? `-${addonKey}` : ''}`;

      const existingIndex = prev.findIndex((item) => item.id === uniqueId);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
        return updated;
      }

      const newItem: CartItem = {
        id: uniqueId,
        name: variant ? `${product.name} (${variant})` : product.name,
        price: product.price,
        quantity,
        variant,
        selectedAddons: addons,
      };

      return [...prev, newItem];
    });

    showNotification(`Added ${product.name} to cart!`);
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((i) => i.id !== cartItemId));
  };

  const updateQuantity = (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === cartItemId ? { ...item, quantity: newQuantity } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const toggleFavorite = (productId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        showNotification('Removed from favourites');
        return prev.filter((id) => id !== productId);
      } else {
        showNotification('Added to favourites ❤️');
        return [...prev, productId];
      }
    });
  };

  const isFavorite = (productId: string) => favorites.includes(productId);

  const pricing = calculateOrderBreakdown(cart, promoCode, orderType);

  return (
    <FoodContext.Provider
      value={{
        products,
        cart,
        favorites,
        promoCode,
        orderType,
        isCartOpen,
        isWishlistOpen,
        isMenuDrawerOpen,
        isSearchOpen,
        activeOrder,
        pricing,
        selectedCategory,
        searchQuery,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleFavorite,
        isFavorite,
        setPromoCode,
        setOrderType,
        setIsCartOpen,
        setIsWishlistOpen,
        setIsMenuDrawerOpen,
        setIsSearchOpen,
        setActiveOrder,
        setSelectedCategory,
        setSearchQuery,
        notification,
        showNotification,
      }}
    >
      {children}
    </FoodContext.Provider>
  );
};

export const useFood = () => {
  const context = useContext(FoodContext);
  if (!context) {
    throw new Error('useFood must be used within FoodProvider');
  }
  return context;
};
