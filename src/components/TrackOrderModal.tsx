import React, { useState } from 'react';
import {
  X,
  Search,
  Clock,
  Package,
  AlertCircle,
  CheckCircle2,
  Phone,
  Bike,
} from 'lucide-react';
import { useFood, ConfirmedOrder } from '../context/FoodContext.tsx';

interface TrackOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TrackOrderModal: React.FC<TrackOrderModalProps> = ({ isOpen, onClose }) => {
  const { activeOrder, setActiveOrder } = useFood();
  const [orderInput, setOrderInput] = useState('');
  const [searchedOrder, setSearchedOrder] = useState<ConfirmedOrder | null>(activeOrder);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (activeOrder) {
      setSearchedOrder(activeOrder);
      setOrderInput((prev) => prev || activeOrder.id);
    }
  }, [activeOrder]);

  const displayedOrder = searchedOrder || activeOrder;

  React.useEffect(() => {
    if (!isOpen || !displayedOrder?.id) return;
    let isCancelled = false;

    const refreshTrackedOrder = async () => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(displayedOrder.id)}`);
        if (!res.ok || isCancelled) return;
        const latest = await res.json();
        if (isCancelled) return;
        setSearchedOrder(latest);
        if (activeOrder && activeOrder.id === latest.id && activeOrder.status !== latest.status) {
          setActiveOrder(latest);
        }
      } catch {
        // Ignore transient network errors during background poll
      }
    };

    refreshTrackedOrder();
    const interval = setInterval(refreshTrackedOrder, 4000);
    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, [isOpen, displayedOrder?.id]);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanId = orderInput.trim().toUpperCase();
    if (!cleanId) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(cleanId)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchedOrder(data);
      } else {
        setError(`No active order found with ID "${cleanId}". Check the format (e.g. FB-12345).`);
      }
    } catch {
      setError('Could not connect to order server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-12">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative max-w-lg mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 my-8">
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-black text-xl text-white">Track Order Status</h3>
              <p className="text-xs text-slate-400">Live Kitchen & Rider Updates</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Order Search Bar */}
          <form onSubmit={handleSearch} className="space-y-2">
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
              Enter Your Order ID
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={orderInput}
                onChange={(e) => setOrderInput(e.target.value)}
                placeholder="e.g. FB-89421"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 uppercase outline-none focus:bg-white focus:border-red-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{loading ? 'Tracking...' : 'Track'}</span>
              </button>
            </div>
            {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
          </form>

          {/* Result view */}
          {displayedOrder ? (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-xs">
                <div>
                  <span className="font-bold text-slate-900 block font-mono text-sm">
                    #{displayedOrder.id}
                  </span>
                  <span className="text-slate-500">Ordered by {displayedOrder.customerName}</span>
                </div>
                <span className="bg-red-50 text-red-600 font-extrabold px-2.5 py-1 rounded-full text-[11px] uppercase">
                  {displayedOrder.status.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Status Indicator */}
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Bike className="w-5 h-5" />
                </div>
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    {displayedOrder.status === 'delivered'
                      ? 'Delivered Successfully'
                      : displayedOrder.status === 'out_for_delivery'
                      ? 'Out for Delivery (Rider en route)'
                      : displayedOrder.status === 'preparing'
                      ? 'Kitchen is preparing your food'
                      : 'Order Received & Confirmed'}
                  </span>
                  <span className="text-slate-500">
                    Est. {displayedOrder.estimatedDeliveryMinutes} mins • {displayedOrder.orderType}
                  </span>
                </div>
              </div>

              {/* Items summary */}
              <div className="text-xs space-y-1 text-slate-600 pt-1">
                {displayedOrder.items.map((i, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {i.quantity}x {i.name}
                    </span>
                    <span className="font-bold text-slate-800">₹{i.price * i.quantity}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-900">
                  <span>Total Amount</span>
                  <span className="text-red-600">₹{displayedOrder.finalTotal}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 text-slate-400 text-xs">
              Place an order to see live real-time kitchen tracking here!
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-500 pt-2">
            <span>Need help with your delivery?</span>
            <a href="tel:9879840008" className="text-red-600 font-bold hover:underline">
              Call 9879840008
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
