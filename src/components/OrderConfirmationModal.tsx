import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  X,
  Clock,
  MapPin,
  Phone,
  Bike,
  ChefHat,
  PackageCheck,
  Sparkles,
  ArrowRight,
  MessageSquare,
} from 'lucide-react';
import { ConfirmedOrder } from '../context/FoodContext.tsx';
import { buildWhatsAppOrderTicketUrl } from '../utils/storeManager.ts';

interface OrderConfirmationModalProps {
  isOpen?: boolean;
  order: ConfirmedOrder | null;
  onClose: () => void;
  onTrackOrder?: () => void;
}

export const OrderConfirmationModal: React.FC<OrderConfirmationModalProps> = ({
  isOpen = true,
  order,
  onClose,
  onTrackOrder,
}) => {
  const [currentStatus, setCurrentStatus] = useState(order?.status || 'received');

  // Sync status whenever a new order is placed
  useEffect(() => {
    if (order?.status) {
      setCurrentStatus(order.status);
    } else {
      setCurrentStatus('received');
    }
  }, [order?.id, order?.status]);

  // Allow pressing Escape key to close the confirmation modal immediately
  useEffect(() => {
    if (!isOpen || !order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, order, onClose]);

  // Poll backend for real order status while modal is open
  useEffect(() => {
    if (!isOpen || !order?.id) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.status) {
            setCurrentStatus(data.status);
          }
        }
      } catch {
        // quiet fallback
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [isOpen, order?.id]);

  if (!isOpen || !order) return null;

  const steps = [
    {
      key: 'received',
      label: 'Order Confirmed',
      desc: 'Sent to Fresh Bites Kitchen',
      icon: CheckCircle2,
    },
    {
      key: 'preparing',
      label: 'Kitchen Preparing',
      desc: 'Cooking fresh with love',
      icon: ChefHat,
    },
    {
      key: 'out_for_delivery',
      label: order.orderType === 'pickup' ? 'Ready for Pickup' : 'Out for Delivery',
      desc: order.orderType === 'pickup' ? 'Waiting at CG Road counter' : 'Rider is on the way',
      icon: Bike,
    },
    {
      key: 'delivered',
      label: order.orderType === 'pickup' ? 'Picked Up' : 'Delivered',
      desc: 'Enjoy your delicious meal!',
      icon: PackageCheck,
    },
  ];

  const statusIndexMap: Record<string, number> = {
    received: 0,
    preparing: 1,
    out_for_delivery: 2,
    delivered: 3,
  };

  const activeStepIdx = statusIndexMap[currentStatus] ?? 0;

  return (
    <div
      data-testid="order-confirmation-modal"
      className="fixed inset-0 z-50 overflow-y-auto"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        data-testid="order-confirmation-backdrop"
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 my-8">
          {/* Header Banner */}
          <div className="p-6 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white text-center relative">
            <button
              type="button"
              onClick={onClose}
              data-testid="close-order-confirmation-x"
              aria-label="Close confirmation"
              className="absolute top-4 right-4 p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-3 shadow-inner">
              <CheckCircle2 className="w-10 h-10 text-white" />
            </div>

            <span className="inline-block px-3 py-1 rounded-full text-xs font-black bg-white/20 uppercase tracking-widest text-emerald-100 mb-1">
              Order Placed Successfully
            </span>
            <h2 className="font-heading font-black text-2xl sm:text-3xl text-white">
              Thank You, {order.customerName.split(' ')[0]}!
            </h2>
            <p className="text-emerald-100 text-xs sm:text-sm mt-1">
              Your order <strong className="text-white font-mono font-bold">#{order.id}</strong> has been received by our CG Road kitchen.
            </p>
          </div>

          <div className="p-6 space-y-6">
            {/* Live Status Tracker Stepper */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Live Order Tracker
                </span>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Est. {order.estimatedDeliveryMinutes} mins
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 relative">
                {steps.map((step, idx) => {
                  const Icon = step.icon;
                  const isDone = idx <= activeStepIdx;
                  const isCurrent = idx === activeStepIdx;

                  return (
                    <div key={step.key} className="flex flex-col items-center text-center">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-1.5 transition-all shadow-xs ${
                          isCurrent
                            ? 'bg-red-600 text-white ring-4 ring-red-100 scale-110'
                            : isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className={`text-[11px] font-bold leading-tight ${
                          isDone ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Order Summary Receipt */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider pb-2 border-b border-slate-200">
                <span>Receipt Summary (#{order.id})</span>
                <span>{order.orderType === 'delivery' ? 'Doorstep Delivery' : 'Self Pickup'}</span>
              </div>

              <div className="space-y-2 text-xs">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-slate-800">
                    <div>
                      <span className="font-semibold">
                        {item.quantity}x {item.name}
                      </span>
                      {item.selectedAddons && item.selectedAddons.length > 0 && (
                        <p className="text-[11px] text-slate-500">
                          + {item.selectedAddons.map((a) => a.name).join(', ')}
                        </p>
                      )}
                    </div>
                    <span className="font-bold text-slate-900">
                      ₹{item.price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-1 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{order.subtotal}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Discount ({order.promoCode})</span>
                    <span>-₹{order.discount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Charges</span>
                  <span className={order.deliveryFee === 0 ? 'text-emerald-600 font-bold' : ''}>
                    {order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-1.5 border-t border-slate-200 text-sm font-extrabold text-slate-900">
                  <span>
                    {order.paymentStatus === 'paid' ? 'Total Paid (Razorpay)' : 'Total Payable'}
                  </span>
                  <span className="font-heading font-black text-lg text-red-600">
                    ₹{order.finalTotal}
                  </span>
                </div>
                {order.paymentStatus === 'paid' && order.razorpayPaymentId && (
                  <div className="flex items-center justify-between pt-1 text-[11px] text-emerald-700 font-semibold">
                    <span>Payment Verified (Razorpay)</span>
                    <span className="font-mono">{order.razorpayPaymentId}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Shop Contact & Instant WhatsApp Order Ticket */}
            <div className="p-4 bg-sky-50/70 border border-sky-100 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-sky-900 block">
                  Instant Counter Notification
                </span>
                <span className="text-sky-700">
                  Send your order ticket directly to our WhatsApp counter or call us
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={buildWhatsAppOrderTicketUrl(order)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Ticket</span>
                </a>
                <a
                  href="tel:9879840008"
                  className="bg-white hover:bg-sky-600 hover:text-white text-sky-800 border border-sky-200 px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>9879840008</span>
                </a>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              {onTrackOrder && (
                <button
                  type="button"
                  onClick={onTrackOrder}
                  data-testid="confirmation-track-order-btn"
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl border-2 border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-sm transition-colors cursor-pointer"
                >
                  Open Order Tracker
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                data-testid="back-to-home-btn"
                className="w-full flex-1 bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-2xl font-bold text-sm transition-colors cursor-pointer"
              >
                Back to Home & Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
