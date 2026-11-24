import React, { useState } from 'react';
import {
  X,
  Bike,
  Store,
  MapPin,
  Phone,
  User,
  FileText,
  CreditCard,
  Banknote,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useFood, ConfirmedOrder } from '../context/FoodContext.tsx';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase.ts';
import { formatItemsSummary } from '../utils/storeManager.ts';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, callback: (response: any) => void) => void;
    };
  }
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderSuccess: (order: ConfirmedOrder) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onOrderSuccess,
}) => {
  const { cart, pricing, promoCode, orderType, setOrderType, clearCart } = useFood();

  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('upi');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusText, setStatusText] = useState('Processing...');
  const [errorMessage, setErrorMessage] = useState('');
  const idempotencyKeyRef = React.useRef<string>('');

  if (!isOpen) return null;

  const finalizeKitchenOrder = async (
    cleanMobile: string,
    razorpayPaymentDetails?: {
      razorpayOrderId: string;
      razorpayPaymentId: string;
    }
  ) => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: customerName.trim().slice(0, 100),
        mobile: cleanMobile.slice(0, 15),
        orderType,
        address: orderType === 'delivery' ? address.trim().slice(0, 300) : undefined,
        specialInstructions: specialInstructions.trim().slice(0, 300) || undefined,
        items: cart,
        promoCode: promoCode || undefined,
        paymentMethod,
        razorpayOrderId: razorpayPaymentDetails?.razorpayOrderId,
        razorpayPaymentId: razorpayPaymentDetails?.razorpayPaymentId,
        idempotencyKey: idempotencyKeyRef.current,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || 'Failed to place order.');
    }

    const createdOrder = data.order;
    const cartSnapshot = [...cart];
    const nameSnapshot = customerName.trim().slice(0, 100);
    const addressSnapshot = orderType === 'delivery' ? address.trim().slice(0, 300) : '';
    const instructionsSnapshot = specialInstructions.trim().slice(0, 300);

    idempotencyKeyRef.current = '';
    setIsSubmitting(false);
    clearCart();
    onClose();
    onOrderSuccess(createdOrder);

    // Persist to Firestore in the background if the user is authenticated with a verified email
    if (auth.currentUser && auth.currentUser.emailVerified) {
      const currentUid = auth.currentUser.uid;
      const orderPath = `orders/${createdOrder.id}`;
      const totalCount = cartSnapshot.reduce((sum, i) => sum + i.quantity, 0) || 1;
      setDoc(doc(db, 'orders', createdOrder.id), {
        orderId: String(createdOrder.id).slice(0, 64),
        customerUid: currentUid,
        customerName: nameSnapshot,
        mobile: cleanMobile.slice(0, 15),
        orderType: orderType === 'pickup' ? 'pickup' : 'delivery',
        address: addressSnapshot,
        specialInstructions: instructionsSnapshot,
        itemsSummary: formatItemsSummary(cartSnapshot),
        itemCount: Math.min(200, Math.max(1, Math.round(totalCount))),
        subtotal: Math.max(0, Math.round(createdOrder.subtotal)),
        deliveryFee: Math.max(0, Math.round(createdOrder.deliveryFee)),
        discount: Math.max(0, Math.round(createdOrder.discount)),
        finalTotal: Math.max(0, Math.round(createdOrder.finalTotal)),
        paymentMethod: paymentMethod === 'upi' ? 'upi' : 'cod',
        status: 'received',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((fsErr) => {
        try {
          handleFirestoreError(fsErr, OperationType.CREATE, orderPath);
        } catch {
          // Logged via handleFirestoreError; do not interrupt customer order confirmation UI
        }
      });
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage('');

    // Validations
    if (!customerName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    const cleanMobile = mobile.replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (orderType === 'delivery' && !address.trim()) {
      setErrorMessage('Please enter your delivery address in Ahmedabad.');
      return;
    }

    if (cart.length === 0) {
      setErrorMessage('Your cart is empty.');
      return;
    }

    const amountPaise = Math.round(pricing.finalTotal * 100);
    if (amountPaise < 100) {
      setErrorMessage('Minimum order amount for checkout is ₹1.00 (100 paise).');
      return;
    }

    setIsSubmitting(true);

    // Cash on Delivery Flow
    if (paymentMethod === 'cod') {
      setStatusText('Placing Order with Kitchen...');
      try {
        await finalizeKitchenOrder(cleanMobile);
      } catch (err: any) {
        setErrorMessage(err.message || 'Something went wrong. Please try again.');
        setIsSubmitting(false);
      }
      return;
    }

    // Razorpay Standard Web Checkout Flow (paymentMethod === 'upi')
    const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
    if (!razorpayKeyId) {
      setErrorMessage('Razorpay Key ID (VITE_RAZORPAY_KEY_ID) is not configured.');
      setIsSubmitting(false);
      return;
    }

    if (typeof window === 'undefined' || !window.Razorpay) {
      setErrorMessage(
        'Razorpay checkout script failed to load. Please check your internet connection or use Cash on Delivery.'
      );
      setIsSubmitting(false);
      return;
    }

    try {
      setStatusText('Initializing Razorpay Checkout...');
      const createOrderRes = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `rcpt_${Date.now()}`,
        }),
      });

      const orderData = await createOrderRes.json();
      if (!createOrderRes.ok || !orderData.order_id) {
        throw new Error(orderData.error || 'Unable to create Razorpay payment order.');
      }

      const options: Record<string, any> = {
        key: razorpayKeyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Fresh Bites',
        description: `Fresh Bites Order (${cart.length} item${cart.length === 1 ? '' : 's'})`,
        order_id: orderData.order_id,
        prefill: {
          name: customerName.trim(),
          contact: cleanMobile,
        },
        notes: {
          orderType,
          address: orderType === 'delivery' ? address.trim().slice(0, 200) : 'Store Pickup - CG Road',
        },
        theme: {
          color: '#E63946',
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
            setErrorMessage(
              'Payment was cancelled. You can retry online payment or choose Cash on Delivery.'
            );
          },
        },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          try {
            setIsSubmitting(true);
            setStatusText('Verifying Payment Signature...');
            const verifyRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success || !verifyData.verified) {
              throw new Error(
                verifyData.error || 'Payment signature verification failed. Order was not charged.'
              );
            }

            setStatusText('Confirming Kitchen Order...');
            await finalizeKitchenOrder(cleanMobile, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
            });
          } catch (verifyErr: any) {
            setIsSubmitting(false);
            setErrorMessage(
              verifyErr.message || 'Payment verification failed. Please contact support.'
            );
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (failureResponse: any) => {
        setIsSubmitting(false);
        const reason =
          failureResponse?.error?.description ||
          failureResponse?.error?.reason ||
          'Your payment could not be completed. Please try again.';
        setErrorMessage(`Payment Failed: ${reason}`);
      });

      rzp.open();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to start Razorpay checkout. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 my-8">
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-red-600 to-rose-600 text-white flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-200">
                Fresh Bites Ahmedabad
              </span>
              <h2 className="font-heading font-black text-2xl text-white">Complete Your Order</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmitOrder} className="p-6 space-y-6">
            {errorMessage && (
              <div
                data-testid="checkout-error-banner"
                className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2.5 text-xs text-red-700 font-semibold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Order Type Toggle */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Order Type
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOrderType('delivery')}
                  className={`p-3.5 rounded-2xl border-2 flex items-center justify-center gap-2.5 text-xs font-bold transition-all cursor-pointer ${
                    orderType === 'delivery'
                      ? 'border-red-600 bg-red-50/50 text-red-700 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Bike className="w-4 h-4" />
                  <span>Doorstep Delivery ({pricing.deliveryFee === 0 ? 'FREE' : '₹35'})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOrderType('pickup')}
                  className={`p-3.5 rounded-2xl border-2 flex items-center justify-center gap-2.5 text-xs font-bold transition-all cursor-pointer ${
                    orderType === 'pickup'
                      ? 'border-red-600 bg-red-50/50 text-red-700 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  <span>Self Pickup (CG Road, 15 Mins)</span>
                </button>
              </div>
            </div>

            {/* Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Customer Name *</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:bg-white focus:border-red-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>10-Digit Mobile Number *</span>
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-100 text-slate-600 text-xs font-bold">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="9879840008"
                    className="w-full bg-slate-50 border border-slate-200 rounded-r-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:bg-white focus:border-red-500 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Delivery Address (only if delivery) */}
            {orderType === 'delivery' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>Delivery Address in Ahmedabad *</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Flat/House No., Building Name, Street / Landmark (e.g. Near CG Square, Navrangpura)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:bg-white focus:border-red-500 transition-all"
                />
              </div>
            )}

            {/* Special Instructions */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>Special Instructions (Optional)</span>
              </label>
              <input
                type="text"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="e.g. Extra spicy red chutney, less ice in mojito, ring the bell"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 outline-none focus:bg-white focus:border-red-500 transition-all"
              />
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Payment Option
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  data-testid="payment-method-razorpay"
                  className={`p-3.5 rounded-2xl border-2 flex items-center justify-between text-xs font-bold cursor-pointer transition-all ${
                    paymentMethod === 'upi'
                      ? 'border-red-600 bg-red-50/50 text-slate-900 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'upi'}
                      onChange={() => setPaymentMethod('upi')}
                      className="accent-red-600"
                    />
                    <div>
                      <span className="block text-slate-900 font-extrabold">
                        Pay Online (Razorpay)
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        UPI, Cards, NetBanking & Wallets
                      </span>
                    </div>
                  </div>
                  <CreditCard className="w-4 h-4 text-red-600 shrink-0" />
                </label>

                <label
                  data-testid="payment-method-cod"
                  className={`p-3.5 rounded-2xl border-2 flex items-center justify-between text-xs font-bold cursor-pointer transition-all ${
                    paymentMethod === 'cod'
                      ? 'border-slate-900 bg-slate-50 text-slate-900 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="accent-slate-900"
                    />
                    <div>
                      <span className="block text-slate-900 font-extrabold">
                        Cash on Delivery
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        Pay Cash or UPI at Doorstep
                      </span>
                    </div>
                  </div>
                  <Banknote className="w-4 h-4 text-slate-600 shrink-0" />
                </label>
              </div>
              {paymentMethod === 'upi' && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Secured by Razorpay Standard Checkout with HMAC-SHA256 signature verification
                  </span>
                </p>
              )}
            </div>

            {/* Order Items & Bill Breakdown Box */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider pb-1 border-b border-slate-200">
                <span>Selected Items ({cart.length})</span>
                <span>Amount</span>
              </div>

              <div className="max-h-32 overflow-y-auto space-y-1 pr-1 text-xs">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between text-slate-700">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span className="font-semibold text-slate-900">
                      ₹{item.price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{pricing.subtotal}</span>
                </div>
                {pricing.discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Discount</span>
                    <span>-₹{pricing.discount}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charges</span>
                  <span className={pricing.deliveryFee === 0 ? 'text-emerald-600 font-bold' : ''}>
                    {orderType === 'pickup'
                      ? 'FREE (Store Pickup)'
                      : pricing.deliveryFee === 0
                      ? 'FREE (Order > ₹200)'
                      : `₹${pricing.deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-1 border-t border-slate-200 text-sm">
                  <span className="font-extrabold text-slate-900">Total Payable</span>
                  <span className="font-heading font-black text-xl text-red-600">
                    ₹{pricing.finalTotal}
                  </span>
                </div>
              </div>
            </div>

            {/* Place Order / Pay with Razorpay CTA */}
            <button
              type="submit"
              disabled={isSubmitting}
              data-testid="checkout-submit-btn"
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white py-4 rounded-2xl font-black text-base shadow-xl shadow-red-500/30 hover:shadow-red-500/40 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{statusText}</span>
                </>
              ) : paymentMethod === 'upi' ? (
                <>
                  <span>Pay with Razorpay • ₹{pricing.finalTotal}</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              ) : (
                <>
                  <span>Place Order • ₹{pricing.finalTotal}</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
