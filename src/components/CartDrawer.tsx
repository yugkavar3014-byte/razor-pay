import React, { useState } from 'react';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Sparkles,
  ArrowRight,
  Tag,
  Check,
  Bike,
  Store,
} from 'lucide-react';
import { useFood } from '../context/FoodContext.tsx';
import { PAIRINGS, PRODUCTS } from '../data/products.ts';
import { FREE_DELIVERY_THRESHOLD } from '../utils/pricing.ts';
import { getFrequentlyBoughtTogether } from '../utils/recommendations.ts';

interface CartDrawerProps {
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onProceedToCheckout }) => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateQuantity,
    addToCart,
    pricing,
    promoCode,
    setPromoCode,
    orderType,
    setOrderType,
    clearCart,
  } = useFood();

  const [inputCode, setInputCode] = useState('');
  const [promoError, setPromoError] = useState('');
  const [promoSuccess, setPromoSuccess] = useState('');

  if (!isCartOpen) return null;

  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const frequentlyBoughtTogether = getFrequentlyBoughtTogether(cart);
  const cheeseDipRec = frequentlyBoughtTogether.find(
    (rec) => rec.id === 'cheese-dip' && rec.triggeredBy === 'Nachos'
  );

  // Free delivery progress percentage
  const progressPercent = Math.min(
    100,
    Math.round((pricing.subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  const handleApplyPromo = () => {
    const clean = inputCode.trim().toUpperCase();
    if (!clean) return;

    if (clean === 'FRESH10' || clean === 'WELCOME50' || clean === 'DELIGHT20') {
      if (clean === 'WELCOME50' && pricing.subtotal < 200) {
        setPromoError('WELCOME50 requires minimum order of ₹200');
        setPromoSuccess('');
        return;
      }
      setPromoCode(clean);
      setPromoSuccess(`Code ${clean} applied successfully!`);
      setPromoError('');
    } else {
      setPromoError('Invalid coupon code. Try "FRESH10"');
      setPromoSuccess('');
    }
  };

  const handleRemovePromo = () => {
    setPromoCode('');
    setInputCode('');
    setPromoSuccess('');
    setPromoError('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={() => setIsCartOpen(false)}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-xs">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900">
                  Your Order Cart
                </h3>
                <p className="text-xs text-slate-500">{totalItemCount} items selected</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-slate-400 hover:text-red-600 p-1.5 transition-colors cursor-pointer"
                  title="Clear all items"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setIsCartOpen(false)}
                aria-label="Close cart"
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Delivery vs Pickup Selector */}
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
            <button
              onClick={() => setOrderType('delivery')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                orderType === 'delivery'
                  ? 'bg-white text-red-600 shadow-xs border border-red-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bike className="w-3.5 h-3.5" />
              <span>Doorstep Delivery</span>
            </button>
            <button
              onClick={() => setOrderType('pickup')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                orderType === 'pickup'
                  ? 'bg-white text-red-600 shadow-xs border border-red-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Store Pickup (Free)</span>
            </button>
          </div>

          {/* Free Delivery Dynamic Progress Meter */}
          {orderType === 'delivery' && (
            <div className="px-5 py-3 bg-gradient-to-r from-sky-50 to-blue-50/50 border-b border-sky-100">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="flex items-center gap-1.5 text-sky-800">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                  {pricing.isFreeDelivery ? (
                    <span className="font-bold text-emerald-700">
                      🎉 Hurray! You've unlocked FREE Delivery!
                    </span>
                  ) : (
                    <span>
                      Add <strong className="text-red-600">₹{pricing.freeDeliveryRemaining}</strong> more for{' '}
                      <strong className="text-sky-700">FREE Delivery</strong>
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  {pricing.subtotal}/₹{FREE_DELIVERY_THRESHOLD}
                </span>
              </div>
              {/* Progress bar line */}
              <div className="w-full bg-sky-200/60 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    pricing.isFreeDelivery ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Cart Items List or Empty State */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-300 mb-4">
                  <ShoppingBag className="w-10 h-10" />
                </div>
                <h4 className="font-heading font-bold text-slate-800 text-base mb-1">
                  Your cart is empty
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mb-6">
                  Add your favourite snacks, samosas, burgers, or loaded nachos from our fresh menu!
                </p>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <>
                {cart.map((item) => {
                  // Find original product or pairing for image
                  const baseProduct =
                    PRODUCTS.find((p) => item.id.startsWith(p.id)) ||
                    PAIRINGS.find((p) => item.id.startsWith(p.id));
                  const itemAddonsTotal = item.selectedAddons?.reduce((sum, a) => sum + a.price, 0) || 0;
                  const unitPrice = item.price + itemAddonsTotal;
                  const isNachosItem =
                    item.id.toLowerCase().includes('nachos') ||
                    item.name.toLowerCase().includes('nachos');

                  return (
                    <div
                      key={item.id}
                      className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {baseProduct?.image && (
                            <img
                              src={baseProduct.image}
                              alt={item.name}
                              className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-100"
                            />
                          )}
                          <div className="min-w-0">
                            <h4 className="font-heading font-bold text-sm text-slate-900 truncate">
                              {item.name}
                            </h4>
                            {item.selectedAddons && item.selectedAddons.length > 0 && (
                              <p className="text-[11px] text-slate-500 truncate">
                                + {item.selectedAddons.map((a) => a.name).join(', ')}
                              </p>
                            )}
                            <span className="text-xs font-black text-red-600">
                              ₹{unitPrice * item.quantity}
                            </span>
                          </div>
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2">
                          <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              aria-label={`Decrease ${item.name} quantity`}
                              className="w-6 h-6 rounded-lg bg-white text-slate-700 hover:text-red-600 flex items-center justify-center font-bold text-xs shadow-2xs cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center font-extrabold text-xs text-slate-800">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              aria-label={`Increase ${item.name} quantity`}
                              className="w-6 h-6 rounded-lg bg-white text-slate-700 hover:text-red-600 flex items-center justify-center font-bold text-xs shadow-2xs cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="p-1.5 text-slate-300 hover:text-red-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Inline 'Add Cheese Dip' recommendation chip when Nachos is in cart */}
                      {isNachosItem && cheeseDipRec && (
                        <div className="pt-2 border-t border-dashed border-amber-200/80 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-600 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                            Complete your Nachos with warm cheese!
                          </span>
                          <button
                            onClick={() =>
                              addToCart({
                                id: cheeseDipRec.id,
                                name: cheeseDipRec.name,
                                price: cheeseDipRec.price,
                                image: cheeseDipRec.image,
                              })
                            }
                            aria-label="Add Cheese Dip"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 hover:bg-red-600 text-amber-900 hover:text-white border border-amber-300 hover:border-red-600 text-[11px] font-extrabold transition-all cursor-pointer shadow-2xs shrink-0"
                          >
                            <Plus className="w-3 h-3 stroke-[2.5]" />
                            <span>Add Cheese Dip</span>
                            <span className="opacity-80">• ₹{cheeseDipRec.price}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Frequently Bought Together Section in Cart Drawer */}
                {frequentlyBoughtTogether.length > 0 && (
                  <div
                    data-testid="frequently-bought-together"
                    className="mt-4 pt-3.5 border-t border-slate-100"
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-red-600" />
                        <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                          Frequently Bought Together
                        </span>
                      </div>
                      <span className="text-[11px] text-sky-600 font-bold bg-sky-50 px-2 py-0.5 rounded-full">
                        Smart Pairings
                      </span>
                    </div>

                    {/* Contextual Recommendation Chips */}
                    {frequentlyBoughtTogether.some((r) => r.isPrimaryChip) && (
                      <div className="flex flex-wrap gap-1.5 mb-2.5">
                        {frequentlyBoughtTogether
                          .filter((r) => r.isPrimaryChip)
                          .map((chip) => (
                            <button
                              key={`chip-${chip.id}`}
                              onClick={() =>
                                addToCart({
                                  id: chip.id,
                                  name: chip.name,
                                  price: chip.price,
                                  image: chip.image,
                                })
                              }
                              aria-label={chip.chipLabel}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-red-50 to-sky-50 hover:from-red-600 hover:to-rose-600 text-slate-800 hover:text-white border border-red-200/80 hover:border-red-600 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                            >
                              <Plus className="w-3 h-3 text-red-600 group-hover:text-white" />
                              <span>{chip.chipLabel}</span>
                              <span className="text-[11px] font-extrabold text-red-600 bg-white/90 px-1.5 py-0.2 rounded-full">
                                ₹{chip.price}
                              </span>
                            </button>
                          ))}
                      </div>
                    )}

                    {/* Detailed Pairing Cards with Direct 'Add' Button */}
                    <div className="space-y-2">
                      {frequentlyBoughtTogether.map((pairing) => (
                        <div
                          key={pairing.id}
                          className="p-2.5 bg-slate-50/90 hover:bg-slate-50 rounded-2xl flex items-center justify-between border border-slate-200/70 text-xs transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={pairing.image}
                              alt={pairing.name}
                              className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white shadow-2xs"
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block truncate">
                                {pairing.name}
                              </span>
                              <span className="text-[11px] text-slate-500 block truncate">
                                {pairing.reason}
                              </span>
                              <span className="font-extrabold text-red-600">
                                ₹{pairing.price}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              addToCart({
                                id: pairing.id,
                                name: pairing.name,
                                price: pairing.price,
                                image: pairing.image,
                              })
                            }
                            aria-label={`Add ${pairing.name}`}
                            className="bg-red-600 hover:bg-red-700 text-white px-3.5 py-1.5 rounded-xl font-extrabold text-xs transition-all cursor-pointer shrink-0 shadow-xs active:scale-95"
                          >
                            Add
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer & Bill Breakdown */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/60 space-y-3">
              {/* Promo code input */}
              <div className="relative">
                {promoCode ? (
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl text-xs text-emerald-800 font-bold">
                    <span className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-emerald-600" />
                      Promo "{promoCode}" applied (-₹{pricing.discount})
                    </span>
                    <button
                      onClick={handleRemovePromo}
                      className="text-emerald-700 hover:text-red-600 text-xs font-bold underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={inputCode}
                        onChange={(e) => setInputCode(e.target.value)}
                        placeholder="Coupon code (e.g. FRESH10)"
                        className="flex-1 bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs uppercase font-bold text-slate-800 outline-none focus:border-red-500"
                      />
                      <button
                        onClick={handleApplyPromo}
                        className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-[11px] text-red-600 mt-1">{promoError}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Bill Details */}
              <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-900">₹{pricing.subtotal}</span>
                </div>

                {pricing.discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Coupon Discount</span>
                    <span>-₹{pricing.discount}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span>Delivery Charges</span>
                  {orderType === 'pickup' ? (
                    <span className="text-emerald-600 font-bold">FREE (Store Pickup)</span>
                  ) : pricing.deliveryFee === 0 ? (
                    <span className="text-emerald-600 font-bold">FREE (Order &gt; ₹200)</span>
                  ) : (
                    <span className="font-bold text-slate-900">₹{pricing.deliveryFee}</span>
                  )}
                </div>

                <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline">
                  <span className="font-heading font-extrabold text-sm text-slate-900">
                    Total Amount
                  </span>
                  <span className="font-heading font-black text-xl text-red-600">
                    ₹{pricing.finalTotal}
                  </span>
                </div>
              </div>

              {/* Checkout CTA */}
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  onProceedToCheckout();
                }}
                className="w-full bg-red-600 hover:bg-red-700 text-white py-3.5 rounded-2xl font-extrabold text-sm shadow-lg shadow-red-500/30 hover:shadow-red-500/40 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
