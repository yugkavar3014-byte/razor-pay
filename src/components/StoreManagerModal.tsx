import React, { useState, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import {
  X,
  ShieldAlert,
  ShieldCheck,
  ChefHat,
  Bell,
  BellOff,
  Bike,
  Store,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
  Search,
  RefreshCw,
  LogOut,
  Lock,
  Sparkles,
  FileText,
  ArrowRight,
  MessageSquare,
  IndianRupee,
  PackageCheck,
  Printer,
  Volume2,
  LayoutGrid,
  Table,
} from 'lucide-react';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase.ts';
import {
  STORE_MANAGER_EMAIL,
  isAuthorizedStoreManager,
  ManagerOrderView,
  OrderStatus,
  getNextOrderStatus,
  getOrderStatusLabel,
  getNextActionLabel,
  calculateStoreAnalytics,
  formatItemsSummary,
  buildWhatsAppOrderTicketUrl,
  formatPrintableOrderReceipt,
  detectNewIncomingOrders,
  RINGTONE_PRESETS,
  RingtonePresetId,
  ManagerViewMode,
  toggleBulkOrderSelection,
  toggleSelectAllVisibleOrders,
  formatManagerTableRow,
  paginateOrders,
  ORDER_STATUS_SEQUENCE,
} from '../utils/storeManager.ts';
import {
  playStoreManagerRingtone,
  triggerBrowserOrderNotification,
} from '../utils/kitchenRingtone.ts';

interface StoreManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen?: () => void;
}

export const StoreManagerModal: React.FC<StoreManagerModalProps> = ({
  isOpen,
  onClose,
  onOpen,
}) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [orders, setOrders] = useState<ManagerOrderView[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ManagerViewMode>('cards');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ringtonePreset, setRingtonePreset] = useState<RingtonePresetId>('urgent_kitchen');
  const [acknowledgedOrderIds, setAcknowledgedOrderIds] = useState<string[]>([]);
  const [isTestingRingtone, setIsTestingRingtone] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('Just now');
  const [printingOrder, setPrintingOrder] = useState<ManagerOrderView | null>(null);

  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const isFetchingOrdersRef = useRef<boolean>(false);
  const adminDocSyncedRef = useRef<boolean>(false);
  const syncedFirestoreOrderIdsRef = useRef<Set<string>>(new Set());

  // Support deterministic local browser verification on localhost
  const getLocalTestAuthOverride = () => {
    if (typeof window === 'undefined') return null;
    const isLocal =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!isLocal) return null;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('testManagerAuth');
    if (mode === 'verified') {
      return {
        uid: 'test-store-manager-uid',
        email: STORE_MANAGER_EMAIL,
        emailVerified: true,
        isLocalTest: true,
      };
    }
    if (mode === 'unauthorized') {
      return {
        uid: 'test-other-user-uid',
        email: 'visitor@example.com',
        emailVerified: true,
        isLocalTest: true,
      };
    }
    return null;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const testOverride = getLocalTestAuthOverride();
  const effectiveUser = testOverride || firebaseUser;
  const isManager = isAuthorizedStoreManager(effectiveUser);
  const isRealFirebaseManager = Boolean(
    firebaseUser && isAuthorizedStoreManager(firebaseUser) && !testOverride
  );

  const ringState = detectNewIncomingOrders(
    orders,
    knownOrderIdsRef.current,
    new Set(acknowledgedOrderIds)
  );

  // Sync orders from backend API & Firestore when authorized as Store Manager (hardened against overlapping polls & N+1 reads)
  const fetchAndSyncOrders = async () => {
    if (!isManager || isFetchingOrdersRef.current) return;
    isFetchingOrdersRef.current = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch('/api/orders', { signal: controller.signal });
      if (!res.ok) return;
      const data = await res.json();
      const serverOrders: ManagerOrderView[] = Array.isArray(data.orders) ? data.orders : [];

      setOrders((prev) => {
        const mergedMap = new Map<string, ManagerOrderView>();
        serverOrders.forEach((o) => mergedMap.set(o.id, o));
        prev.forEach((existingOrder) => {
          if (!mergedMap.has(existingOrder.id)) {
            mergedMap.set(existingOrder.id, existingOrder);
          }
        });
        return Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      });
      setLastSyncedAt(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );

      // If authenticated with real Firebase Auth as Store Manager, ensure admin doc & unsynced orders exist in Firestore without N+1 repeated reads
      if (isRealFirebaseManager && firebaseUser) {
        if (!adminDocSyncedRef.current) {
          const adminPath = `admins/${firebaseUser.uid}`;
          try {
            const adminRef = doc(db, 'admins', firebaseUser.uid);
            const snap = await getDoc(adminRef);
            if (!snap.exists()) {
              await setDoc(adminRef, {
                uid: firebaseUser.uid,
                email: firebaseUser.email || STORE_MANAGER_EMAIL,
                role: 'store_manager',
                createdAt: serverTimestamp(),
              });
            }
            adminDocSyncedRef.current = true;
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, adminPath);
          }
        }

        // Only sync up to 5 unsynced orders per poll cycle so 200 concurrent orders never cause a Firestore write burst
        const unsyncedOrders = serverOrders
          .filter((o) => !syncedFirestoreOrderIdsRef.current.has(o.id))
          .slice(0, 5);

        for (const srvOrder of unsyncedOrders) {
          syncedFirestoreOrderIdsRef.current.add(srvOrder.id);
          const orderPath = `orders/${srvOrder.id}`;
          try {
            const orderRef = doc(db, 'orders', srvOrder.id);
            const snap = await getDoc(orderRef);
            if (!snap.exists()) {
              const totalCount =
                srvOrder.items?.reduce((sum, i) => sum + i.quantity, 0) || 1;
              await setDoc(orderRef, {
                orderId: srvOrder.id.slice(0, 64),
                customerUid: firebaseUser.uid,
                customerName: srvOrder.customerName.slice(0, 100),
                mobile: srvOrder.mobile.replace(/\D/g, '').slice(0, 15),
                orderType: srvOrder.orderType === 'pickup' ? 'pickup' : 'delivery',
                address: (srvOrder.address || '').slice(0, 300),
                specialInstructions: (srvOrder.specialInstructions || '').slice(0, 300),
                itemsSummary: formatItemsSummary(srvOrder.items || []),
                itemCount: Math.min(200, Math.max(1, Math.round(totalCount))),
                subtotal: Math.max(0, Math.round(srvOrder.subtotal)),
                deliveryFee: Math.max(0, Math.round(srvOrder.deliveryFee)),
                discount: Math.max(0, Math.round(srvOrder.discount)),
                finalTotal: Math.max(0, Math.round(srvOrder.finalTotal)),
                paymentMethod: srvOrder.paymentMethod === 'upi' ? 'upi' : 'cod',
                status: srvOrder.status,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, orderPath);
          }
        }
      }
    } catch {
      // Quiet fallback on transient network issues
    } finally {
      clearTimeout(timeoutId);
      isFetchingOrdersRef.current = false;
    }
  };

  // Poll server orders every 3 seconds whenever authorized as Store Manager (even when modal is minimized)
  useEffect(() => {
    if (!isManager) return;
    fetchAndSyncOrders();
    const interval = setInterval(fetchAndSyncOrders, 3000);
    return () => clearInterval(interval);
  }, [isOpen, isManager, isRealFirebaseManager]);

  // Attach real-time Firestore onSnapshot listener when signed in with Firebase Auth as Store Manager
  useEffect(() => {
    if (!isRealFirebaseManager || !firebaseUser) return;

    const ordersPath = 'orders';
    const unsubscribe = onSnapshot(
      collection(db, ordersPath),
      (snapshot) => {
        const fsOrders: Map<string, Partial<ManagerOrderView>> = new Map();
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          fsOrders.set(docSnap.id, {
            id: d.orderId || docSnap.id,
            customerName: d.customerName,
            mobile: d.mobile,
            orderType: d.orderType,
            address: d.address,
            specialInstructions: d.specialInstructions,
            itemsSummary: d.itemsSummary,
            subtotal: d.subtotal,
            deliveryFee: d.deliveryFee,
            discount: d.discount,
            finalTotal: d.finalTotal,
            paymentMethod: d.paymentMethod,
            status: d.status,
          });
        });

        setOrders((prev) => {
          const existingIds = new Set(prev.map((o) => o.id));
          const updated = prev.map((order) => {
            const fsMatch = fsOrders.get(order.id);
            if (fsMatch && fsMatch.status) {
              return { ...order, status: fsMatch.status as OrderStatus };
            }
            return order;
          });

          fsOrders.forEach((fsOrder, id) => {
            if (!existingIds.has(id) && fsOrder.customerName) {
              updated.unshift({
                id,
                customerName: fsOrder.customerName || 'Guest Customer',
                mobile: fsOrder.mobile || '',
                orderType: fsOrder.orderType === 'pickup' ? 'pickup' : 'delivery',
                address: fsOrder.address || '',
                specialInstructions: fsOrder.specialInstructions || '',
                items: [],
                itemsSummary: fsOrder.itemsSummary || 'Fresh Bites Order',
                subtotal: Number(fsOrder.subtotal) || 0,
                deliveryFee: Number(fsOrder.deliveryFee) || 0,
                discount: Number(fsOrder.discount) || 0,
                finalTotal: Number(fsOrder.finalTotal) || 0,
                paymentMethod: fsOrder.paymentMethod === 'upi' ? 'upi' : 'cod',
                status: (fsOrder.status as OrderStatus) || 'received',
                createdAt: new Date().toISOString(),
                estimatedDeliveryMinutes: fsOrder.orderType === 'pickup' ? 15 : 30,
              });
            }
          });

          return updated;
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, ordersPath);
      }
    );

    return () => unsubscribe();
  }, [isRealFirebaseManager, firebaseUser]);

  // Immediately chime & send browser notification when a brand-new 'received' order arrives
  useEffect(() => {
    if (!isManager) return;
    const currentDetection = detectNewIncomingOrders(
      orders,
      knownOrderIdsRef.current,
      new Set(acknowledgedOrderIds)
    );

    if (currentDetection.newlyArrivedOrders.length > 0) {
      currentDetection.newlyArrivedOrders.forEach((newOrder) => {
        knownOrderIdsRef.current.add(newOrder.id);
        triggerBrowserOrderNotification(newOrder);
      });
      if (soundEnabled) {
        playStoreManagerRingtone(ringtonePreset);
      }
    }

    // Track all non-received order IDs as known as well
    orders.forEach((o) => {
      if (o.status !== 'received') {
        knownOrderIdsRef.current.add(o.id);
      }
    });
  }, [orders, isManager, soundEnabled, ringtonePreset, acknowledgedOrderIds]);

  // Continuous Repeating Kitchen Ringtone Loop while unacknowledged 'received' orders await acceptance
  useEffect(() => {
    if (!isManager || !soundEnabled || !ringState.shouldRing) return;

    // Play immediately when entering active ringing state or opening the modal
    playStoreManagerRingtone(ringtonePreset);

    const ringInterval = setInterval(() => {
      playStoreManagerRingtone(ringtonePreset);
    }, 3800);

    return () => clearInterval(ringInterval);
  }, [isManager, isOpen, soundEnabled, ringState.shouldRing, ringtonePreset]);

  const handleTestRingtone = () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    setSoundEnabled(true);
    playStoreManagerRingtone(ringtonePreset);
    setIsTestingRingtone(true);
    setTimeout(() => setIsTestingRingtone(false), 1400);
  };

  const handleSilenceRingtone = () => {
    const receivedIds = orders.filter((o) => o.status === 'received').map((o) => o.id);
    setAcknowledgedOrderIds((prev) => Array.from(new Set([...prev, ...receivedIds])));
  };

  const handleManagerSignIn = async () => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      setAuthError(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleManagerSignOut = async () => {
    setAuthError('');
    try {
      await signOut(auth);
    } catch {
      // Ignore signout error
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    if (!isManager) return;
    setUpdatingOrderId(orderId);
    // Also acknowledge the order so the ringtone stops immediately
    setAcknowledgedOrderIds((prev) => (prev.includes(orderId) ? prev : [...prev, orderId]));

    try {
      // 1. Update Express backend so customer live tracker immediately reflects the change
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
        );
      }

      // 2. Update Firestore document if authenticated with Firebase
      if (isRealFirebaseManager && firebaseUser) {
        const orderPath = `orders/${orderId}`;
        try {
          const orderRef = doc(db, 'orders', orderId);
          await updateDoc(orderRef, {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, orderPath);
        }
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleBulkUpdateStatus = async (nextStatus: OrderStatus) => {
    if (!isManager || selectedOrderIds.length === 0) return;
    setIsBulkUpdating(true);
    const targetIds = [...selectedOrderIds];
    const targetSet = new Set(targetIds);
    // Acknowledge all bulk-updated orders immediately so ringtone stops
    setAcknowledgedOrderIds((prev) => Array.from(new Set([...prev, ...targetIds])));

    try {
      const res = await fetch('/api/orders/bulk-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: targetIds, status: nextStatus }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (targetSet.has(o.id) ? { ...o, status: nextStatus } : o))
        );
      } else {
        // Fallback if bulk endpoint fails
        for (const orderId of targetIds) {
          await handleUpdateOrderStatus(orderId, nextStatus);
        }
      }

      if (isRealFirebaseManager && firebaseUser) {
        for (const orderId of targetIds.slice(0, 20)) {
          const orderPath = `orders/${orderId}`;
          try {
            const orderRef = doc(db, 'orders', orderId);
            await updateDoc(orderRef, {
              status: nextStatus,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, orderPath);
          }
        }
      }

      setSelectedOrderIds([]);
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handlePrintReceipt = (order: ManagerOrderView) => {
    flushSync(() => {
      setPrintingOrder(order);
    });
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  // If modal is closed, still render a floating high-priority Ringing Alert for the Store Manager when a new order is ringing
  if (!isOpen) {
    if (isManager && ringState.shouldRing) {
      const latestRinging = ringState.unacknowledgedReceivedOrders[0];
      return (
        <div
          data-testid="floating-manager-ring-alert"
          className="fixed top-20 right-4 z-50 max-w-md bg-red-600 text-white p-4 rounded-2xl shadow-2xl border-2 border-white flex flex-col gap-3 animate-bounce"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white text-red-600 flex items-center justify-center shrink-0 shadow-sm">
                <Volume2 className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-rose-100">
                  Store Manager Ringtone Alert
                </div>
                <div className="font-heading font-black text-sm">
                  {ringState.unacknowledgedReceivedOrders.length} New Order
                  {ringState.unacknowledgedReceivedOrders.length > 1 ? 's' : ''} Ringing! (#
                  {latestRinging.id})
                </div>
                <div className="text-xs text-rose-100">
                  {latestRinging.customerName} • ₹{latestRinging.finalTotal}
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpen && (
              <button
                type="button"
                onClick={onOpen}
                className="flex-1 bg-white text-red-600 hover:bg-rose-50 py-2 px-3 rounded-xl font-extrabold text-xs uppercase tracking-wider cursor-pointer"
              >
                Open Kitchen & Accept
              </button>
            )}
            <button
              type="button"
              onClick={handleSilenceRingtone}
              className="bg-red-800/80 hover:bg-red-900 text-white py-2 px-3 rounded-xl font-bold text-xs cursor-pointer"
            >
              Silence Ringtone
            </button>
          </div>
        </div>
      );
    }
    return null;
  }

  const activeReceipt = printingOrder ? formatPrintableOrderReceipt(printingOrder) : null;

  const analytics = calculateStoreAnalytics(orders);

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesStatus;
    const matchesSearch =
      order.id.toLowerCase().includes(q) ||
      order.customerName.toLowerCase().includes(q) ||
      order.mobile.toLowerCase().includes(q) ||
      (order.address || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const pagination = paginateOrders(filteredOrders, currentPage, pageSize);
  const displayedOrders = pagination.pagedItems;

  return (
    <div
      data-testid="store-manager-modal"
      className="fixed inset-0 z-50 overflow-y-auto p-3 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs transition-opacity"
      />

      <div className="relative max-w-6xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 my-4">
        {/* Top Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-600/30">
              <ChefHat className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-heading font-black text-lg sm:text-xl text-white">
                  Fresh Bites — Store Manager & Kitchen Portal
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-600/20 text-red-400 border border-red-500/30">
                  Manager Only
                </span>
              </div>
              <p className="text-xs text-slate-400">
                CG Road & SG Highway Counter • Real-Time Order Recognition & Kitchen Dispatch
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isManager && (
              <>
                {/* Ringtone Tone Preset Selector */}
                <select
                  aria-label="Select kitchen ringtone sound"
                  data-testid="ringtone-preset-select"
                  value={ringtonePreset}
                  onChange={(e) => {
                    const nextPreset = e.target.value as RingtonePresetId;
                    setRingtonePreset(nextPreset);
                    setSoundEnabled(true);
                    playStoreManagerRingtone(nextPreset);
                  }}
                  className="bg-slate-800 text-slate-100 border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold outline-none focus:border-sky-400 cursor-pointer"
                >
                  {RINGTONE_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      🔔 {preset.label}
                    </option>
                  ))}
                </select>

                {/* Test Ringtone Button */}
                <button
                  type="button"
                  onClick={handleTestRingtone}
                  data-testid="test-ringtone-btn"
                  title="Play a test kitchen order ringtone"
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
                    isTestingRingtone
                      ? 'bg-red-600 text-white border-red-400 scale-105 shadow-md shadow-red-500/30'
                      : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-slate-700'
                  }`}
                >
                  <Volume2 className={`w-4 h-4 ${isTestingRingtone ? 'animate-bounce' : ''}`} />
                  <span>{isTestingRingtone ? 'Ringing...' : 'Test Ringtone'}</span>
                </button>

                {/* Ringtone Mute / Unmute Toggle */}
                <button
                  type="button"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  data-testid="toggle-ringtone-btn"
                  title={soundEnabled ? 'Mute kitchen ringtone' : 'Enable kitchen ringtone'}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    soundEnabled
                      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  <span className="hidden sm:inline">
                    {soundEnabled ? 'Ringtone ON' : 'Ringtone Muted'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={fetchAndSyncOrders}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                  title="Refresh orders"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </>
            )}

            {effectiveUser && !testOverride && (
              <button
                onClick={handleManagerSignOut}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}

            <button
              onClick={onClose}
              aria-label="Close Store Manager Portal"
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* BODY: Strict Access Control Check */}
        {!authReady && !testOverride ? (
          <div className="p-12 text-center text-slate-500 text-sm font-semibold">
            Verifying Store Manager credentials...
          </div>
        ) : !effectiveUser ? (
          /* STATE 1: Not Signed In -> Show Manager Login Gate */
          <div
            data-testid="manager-login-gate"
            className="p-8 sm:p-12 max-w-lg mx-auto text-center space-y-6"
          >
            <div className="w-16 h-16 rounded-3xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center mx-auto shadow-xs">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-sky-50 text-sky-800 border border-sky-200">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
                Protected Store Owner Access
              </span>
              <h3 className="font-heading font-black text-2xl text-slate-900">
                Store Manager Authentication Required
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                This portal displays live incoming customer orders, delivery addresses, and kitchen
                controls. Access is strictly restricted to the verified Head of Store account (
                <strong className="text-slate-900 font-mono">{STORE_MANAGER_EMAIL}</strong>).
              </p>
            </div>

            {authError && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs font-semibold text-red-700">
                {authError}
              </div>
            )}

            <button
              onClick={handleManagerSignIn}
              disabled={isSigningIn}
              data-testid="manager-google-signin-btn"
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white py-3.5 px-6 rounded-2xl font-extrabold text-sm shadow-lg shadow-red-500/25 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>
                {isSigningIn
                  ? 'Verifying Google Account...'
                  : 'Sign In as Store Manager (Google)'}
              </span>
            </button>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-left text-xs text-slate-600 space-y-1.5">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-red-600" />
                <span>Zero-Trust Security Enforcement</span>
              </div>
              <p>
                • Any other Google account or unauthenticated visitor is automatically blocked by
                both the portal gate and Firestore Security Rules.
              </p>
              <p>
                • Once signed in with <strong>{STORE_MANAGER_EMAIL}</strong>, incoming orders ring
                automatically and update customers' live order trackers in real time.
              </p>
            </div>
          </div>
        ) : !isManager ? (
          /* STATE 2: Signed In as Wrong User -> Strictly Block Access */
          <div
            data-testid="manager-access-denied"
            className="p-8 sm:p-12 max-w-lg mx-auto text-center space-y-6"
          >
            <div className="w-16 h-16 rounded-3xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-50 text-red-600 border border-red-200">
                Access Denied • Unauthorized Account
              </span>
              <h3 className="font-heading font-black text-2xl text-slate-900">
                Restricted to Head of Store Only
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                You are currently signed in as{' '}
                <strong className="text-slate-900 font-mono">
                  {effectiveUser.email || 'Unknown Account'}
                </strong>
                . Only the verified Store Manager (
                <strong className="text-red-600 font-mono">{STORE_MANAGER_EMAIL}</strong>) is
                authorized to view or manage store orders.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={handleManagerSignOut}
                className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-2xl font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer"
              >
                Sign Out & Switch to Manager Account
              </button>
              <button
                onClick={onClose}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer"
              >
                Return to Storefront
              </button>
            </div>
          </div>
        ) : (
          /* STATE 3: Verified Store Manager -> Full Live Kitchen & Order Recognition Board */
          <div data-testid="manager-dashboard-board" className="p-5 sm:p-6 space-y-6 bg-slate-50/60">
            {/* Active Incoming Order Ringtone Alert Banner */}
            {ringState.shouldRing && (
              <div
                data-testid="active-ringing-banner"
                className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 text-white shadow-xl shadow-red-600/25 border-2 border-red-300 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white text-red-600 flex items-center justify-center shrink-0 shadow-md">
                    <Volume2 className="w-6 h-6 animate-bounce" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white text-red-600">
                        {soundEnabled ? '🔔 Ringtone Active (Repeating)' : '🔕 Ringtone Muted'}
                      </span>
                      <span className="text-xs font-bold text-rose-100">
                        {
                          RINGTONE_PRESETS.find((p) => p.id === ringtonePreset)?.label
                        }
                      </span>
                    </div>
                    <h3 className="font-heading font-black text-base sm:text-lg text-white">
                      {ringState.unacknowledgedReceivedOrders.length} Incoming Order
                      {ringState.unacknowledgedReceivedOrders.length > 1 ? 's' : ''} Ringing for
                      Kitchen Acceptance!
                    </h3>
                    <p className="text-xs text-rose-100 font-medium">
                      {ringState.unacknowledgedReceivedOrders
                        .map(
                          (o) =>
                            `#${o.id} • ${o.customerName} (₹${o.finalTotal} • ${
                              o.orderType === 'pickup' ? 'Self Pickup' : 'Delivery'
                            })`
                        )
                        .join('  |  ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const firstOrder = ringState.unacknowledgedReceivedOrders[0];
                      if (firstOrder) {
                        handleUpdateOrderStatus(firstOrder.id, 'preparing');
                      }
                    }}
                    data-testid="accept-ringing-order-btn"
                    className="bg-white hover:bg-rose-50 text-red-600 px-4 py-2.5 rounded-xl font-extrabold text-xs uppercase tracking-wider shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      Accept & Start Cooking (#
                      {ringState.unacknowledgedReceivedOrders[0]?.id})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSilenceRingtone}
                    data-testid="silence-ringtone-btn"
                    className="bg-red-900/70 hover:bg-red-950 text-white border border-red-300/40 px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <BellOff className="w-3.5 h-3.5" />
                    <span>Silence Ringtone</span>
                  </button>
                </div>
              </div>
            )}

            {/* Verified Manager Identity Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-bold text-slate-800">
                  Verified Head of Store:{' '}
                  <span className="font-mono text-red-600">{effectiveUser.email}</span>
                </span>
                <span className="hidden md:inline text-slate-400">•</span>
                <span className="hidden md:inline text-slate-500">
                  Last synced: {lastSyncedAt}
                </span>
              </div>

              {analytics.newOrdersCount > 0 && (
                <div className="flex items-center gap-2 bg-red-600 text-white px-3.5 py-1 rounded-full text-xs font-extrabold animate-pulse">
                  <Bell className="w-3.5 h-3.5" />
                  <span>
                    {analytics.newOrdersCount} New Order
                    {analytics.newOrdersCount > 1 ? 's' : ''} Waiting for Kitchen Acceptance!
                  </span>
                </div>
              )}
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 bg-white rounded-2xl border-2 border-red-200 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-bold text-red-600 uppercase tracking-wider mb-1">
                  <span>1. New Orders</span>
                  <Bell className="w-4 h-4" />
                </div>
                <div
                  data-testid="kpi-new-orders"
                  className="font-heading font-black text-3xl text-red-600"
                >
                  {analytics.newOrdersCount}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Requires immediate kitchen acceptance
                </p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-sky-200 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-bold text-sky-700 uppercase tracking-wider mb-1">
                  <span>2. Preparing</span>
                  <ChefHat className="w-4 h-4 text-sky-600" />
                </div>
                <div
                  data-testid="kpi-preparing-orders"
                  className="font-heading font-black text-3xl text-slate-900"
                >
                  {analytics.preparingCount}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">Currently cooking in kitchen</p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                  <span>3. Out / Ready</span>
                  <Bike className="w-4 h-4 text-emerald-600" />
                </div>
                <div
                  data-testid="kpi-out-orders"
                  className="font-heading font-black text-3xl text-slate-900"
                >
                  {analytics.outForDeliveryCount}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  With delivery rider or at counter
                </p>
              </div>

              <div className="p-4 bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl shadow-2xs">
                <div className="flex items-center justify-between text-xs font-bold text-sky-300 uppercase tracking-wider mb-1">
                  <span>Store Revenue</span>
                  <IndianRupee className="w-4 h-4" />
                </div>
                <div
                  data-testid="kpi-total-revenue"
                  className="font-heading font-black text-3xl text-white"
                >
                  ₹{analytics.totalRevenue}
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {analytics.totalOrders} total orders ({analytics.deliveryOrdersCount} delivery •{' '}
                  {analytics.pickupOrdersCount} pickup)
                </p>
              </div>
            </div>

            {/* Filter Tabs, Search Bar & View Mode Toggle (Cards vs Table) */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'all', label: `All Orders (${analytics.totalOrders})` },
                  { key: 'received', label: `New (${analytics.newOrdersCount})` },
                  { key: 'preparing', label: `Preparing (${analytics.preparingCount})` },
                  {
                    key: 'out_for_delivery',
                    label: `Out / Ready (${analytics.outForDeliveryCount})`,
                  },
                  { key: 'delivered', label: `Completed (${analytics.completedCount})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setStatusFilter(tab.key as 'all' | OrderStatus)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      statusFilter === tab.key
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Order #FB, name, or phone..."
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-red-500"
                  />
                </div>

                {/* Card vs Table View Mode Toggle */}
                <div
                  role="group"
                  aria-label="Order view mode"
                  data-testid="manager-view-toggle"
                  className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    data-testid="view-mode-cards-btn"
                    aria-pressed={viewMode === 'cards'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      viewMode === 'cards'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    data-testid="view-mode-table-btn"
                    aria-pressed={viewMode === 'table'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      viewMode === 'table'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Table className="w-3.5 h-3.5" />
                    <span>Table</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Live Kitchen Order Tickets (KOT) List: Cards View vs Table View */}
            {filteredOrders.length > 20 && (
              <div
                data-testid="manager-pagination-bar"
                className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="font-bold text-slate-600">
                  Showing{' '}
                  <span className="font-extrabold text-slate-900">
                    {pagination.startIndex + 1}–{pagination.endIndex}
                  </span>{' '}
                  of <span className="font-extrabold text-slate-900">{pagination.totalItems}</span>{' '}
                  orders (Peak Load Protected)
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 font-bold text-slate-600">
                    <span>Per Page:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      data-testid="manager-page-size-select"
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-extrabold text-slate-800 outline-none cursor-pointer"
                    >
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                      <option value={500}>All (Up to 500)</option>
                    </select>
                  </label>

                  {pagination.totalPages > 1 && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={pagination.safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 font-extrabold text-slate-700 cursor-pointer"
                      >
                        Prev
                      </button>
                      <span className="px-2 font-extrabold text-slate-800">
                        Page {pagination.safePage} / {pagination.totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={pagination.safePage >= pagination.totalPages}
                        onClick={() =>
                          setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 font-extrabold text-slate-700 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 space-y-2">
                <PackageCheck className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="font-heading font-bold text-base text-slate-800">
                  No orders in this view
                </h4>
                <p className="text-xs text-slate-500">
                  New customer orders placed on the website will appear here automatically.
                </p>
              </div>
            ) : viewMode === 'cards' ? (
              <div
                data-testid="manager-cards-view"
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                {displayedOrders.map((order) => {
                  const nextStatus = getNextOrderStatus(order.status);
                  const nextActionLabel = getNextActionLabel(order.status, order.orderType);
                  const isNew = order.status === 'received';
                  const whatsappUrl = buildWhatsAppOrderTicketUrl(order);

                  return (
                    <div
                      key={order.id}
                      data-testid={`manager-order-card-${order.id}`}
                      className={`bg-white rounded-2xl border-2 p-5 flex flex-col justify-between gap-4 transition-all shadow-xs ${
                        isNew
                          ? 'border-red-500 ring-4 ring-red-50'
                          : order.status === 'preparing'
                          ? 'border-sky-300'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="space-y-3.5">
                        {/* Ticket Header: Order ID, Type & Status Badge */}
                        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono font-black text-base text-slate-900 whitespace-nowrap">
                                #{order.id}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold whitespace-nowrap ${
                                  order.orderType === 'delivery'
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {order.orderType === 'delivery' ? (
                                  <>
                                    <Bike className="w-3 h-3 shrink-0" /> Doorstep Delivery
                                  </>
                                ) : (
                                  <>
                                    <Store className="w-3 h-3 shrink-0" /> Self Pickup
                                  </>
                                )}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-slate-100 text-slate-700 whitespace-nowrap">
                                {(order.paymentMethod || 'cod').toUpperCase()}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                              <Clock className="w-3 h-3" />
                              <span>
                                Placed{' '}
                                {new Date(order.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>

                          <span
                            data-testid={`manager-order-status-${order.id}`}
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide whitespace-nowrap shrink-0 ${
                              order.status === 'received'
                                ? 'bg-red-600 text-white'
                                : order.status === 'preparing'
                                ? 'bg-sky-100 text-sky-800'
                                : order.status === 'out_for_delivery'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {getOrderStatusLabel(order.status, order.orderType)}
                          </span>
                        </div>

                        {/* Customer Identity & Delivery Recognition Box */}
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-slate-900 text-sm">
                              {order.customerName}
                            </span>
                            <a
                              href={`tel:${order.mobile}`}
                              className="inline-flex items-center gap-1 text-red-600 hover:underline font-extrabold"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>+91 {order.mobile}</span>
                            </a>
                          </div>

                          {order.orderType === 'delivery' && order.address && (
                            <div className="flex items-start gap-1.5 text-slate-600 pt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                              <span>{order.address}</span>
                            </div>
                          )}

                          {order.specialInstructions && (
                            <div className="mt-1.5 pt-1.5 border-t border-dashed border-slate-200 flex items-start gap-1.5 text-amber-900 bg-amber-50/80 px-2.5 py-1.5 rounded-lg font-semibold">
                              <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>Note: {order.specialInstructions}</span>
                            </div>
                          )}
                        </div>

                        {/* Kitchen Ticket Items */}
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                            Kitchen Order Ticket (KOT)
                          </div>
                          {order.items && order.items.length > 0 ? (
                            <div className="space-y-1 text-xs">
                              {order.items.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between py-1 border-b border-slate-100 last:border-none"
                                >
                                  <span className="font-bold text-slate-900">
                                    <span className="inline-block bg-red-50 text-red-600 font-black px-1.5 py-0.5 rounded mr-1.5">
                                      {item.quantity}x
                                    </span>
                                    {item.name}
                                  </span>
                                  <span className="font-bold text-slate-700">
                                    ₹{item.price * item.quantity}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs font-bold text-slate-800">
                              {order.itemsSummary || 'Fresh Bites Order'}
                            </p>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-sm">
                            <span className="font-extrabold text-slate-700">Total Bill Amount</span>
                            <span className="font-heading font-black text-lg text-red-600">
                              ₹{order.finalTotal}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Manager Action Controls */}
                      <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        {/* Primary Next Step CTA */}
                        {nextStatus && nextActionLabel ? (
                          <button
                            onClick={() => handleUpdateOrderStatus(order.id, nextStatus)}
                            disabled={updatingOrderId === order.id}
                            data-testid={`advance-order-${order.id}`}
                            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white py-2.5 px-4 rounded-xl font-extrabold text-xs uppercase tracking-wider shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>
                              {updatingOrderId === order.id
                                ? 'Updating Status...'
                                : nextActionLabel}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="w-full bg-emerald-50 border border-emerald-200 text-emerald-800 py-2 px-4 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>Order Completed & Fulfilled</span>
                          </div>
                        )}

                        {/* Quick Stage Selector, Print Receipt & WhatsApp Ticket Dispatch */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {ORDER_STATUS_SEQUENCE.map((st) => (
                              <button
                                key={st}
                                onClick={() => handleUpdateOrderStatus(order.id, st)}
                                disabled={updatingOrderId === order.id || order.status === st}
                                title={`Set status to ${st}`}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                                  order.status === st
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                }`}
                              >
                                {st === 'received'
                                  ? 'New'
                                  : st === 'preparing'
                                  ? 'Cook'
                                  : st === 'out_for_delivery'
                                  ? 'Out'
                                  : 'Done'}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handlePrintReceipt(order)}
                              data-testid={`print-receipt-${order.id}`}
                              aria-label={`Print Receipt for order ${order.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-600 text-sky-900 hover:text-white border border-sky-200 text-[11px] font-extrabold transition-colors cursor-pointer"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print Receipt</span>
                            </button>

                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 text-[11px] font-bold transition-colors"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>WhatsApp Ticket</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* TABLE VIEW FOR BULK ORDER MANAGEMENT */
              <div data-testid="manager-table-view" className="space-y-3">
                {/* Bulk Management Action Bar */}
                <div
                  data-testid="bulk-management-bar"
                  className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 transition-colors ${
                    selectedOrderIds.length > 0
                      ? 'bg-slate-900 text-white border-slate-800 shadow-md'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        data-testid="select-all-orders-checkbox"
                        checked={
                          filteredOrders.length > 0 &&
                          filteredOrders.every((o) => selectedOrderIds.includes(o.id))
                        }
                        onChange={() =>
                          setSelectedOrderIds((prev) =>
                            toggleSelectAllVisibleOrders(prev, filteredOrders)
                          )
                        }
                        className="w-4 h-4 rounded accent-red-600 cursor-pointer"
                      />
                      <span>
                        {selectedOrderIds.length > 0
                          ? `${selectedOrderIds.length} order${
                              selectedOrderIds.length > 1 ? 's' : ''
                            } selected for bulk action`
                          : `Select orders for bulk status management (${filteredOrders.length} visible)`}
                      </span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                      Bulk Set Status:
                    </span>
                    <button
                      type="button"
                      disabled={selectedOrderIds.length === 0 || isBulkUpdating}
                      onClick={() => handleBulkUpdateStatus('preparing')}
                      data-testid="bulk-status-preparing"
                      className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white transition-all cursor-pointer"
                    >
                      Accept & Cook ({selectedOrderIds.length})
                    </button>
                    <button
                      type="button"
                      disabled={selectedOrderIds.length === 0 || isBulkUpdating}
                      onClick={() => handleBulkUpdateStatus('out_for_delivery')}
                      data-testid="bulk-status-out_for_delivery"
                      className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white transition-all cursor-pointer"
                    >
                      Mark Out / Ready
                    </button>
                    <button
                      type="button"
                      disabled={selectedOrderIds.length === 0 || isBulkUpdating}
                      onClick={() => handleBulkUpdateStatus('delivered')}
                      data-testid="bulk-status-delivered"
                      className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white transition-all cursor-pointer"
                    >
                      Mark Completed
                    </button>
                    {selectedOrderIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedOrderIds([])}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-700 hover:bg-slate-600 text-slate-200 transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Responsive Orders Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                          <th className="py-3 pl-4 pr-2 w-10">
                            <span className="sr-only">Select</span>
                          </th>
                          <th className="py-3 px-3">Order & Time</th>
                          <th className="py-3 px-3">Customer</th>
                          <th className="py-3 px-3">Type & Location</th>
                          <th className="py-3 px-3">Ordered Items</th>
                          <th className="py-3 px-3">Total</th>
                          <th className="py-3 px-3">Status & Stage</th>
                          <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {displayedOrders.map((order) => {
                          const row = formatManagerTableRow(order);
                          const isSelected = selectedOrderIds.includes(order.id);
                          const isNew = order.status === 'received';
                          const whatsappUrl = buildWhatsAppOrderTicketUrl(order);

                          return (
                            <tr
                              key={order.id}
                              data-testid={`manager-table-row-${order.id}`}
                              className={`transition-colors ${
                                isSelected
                                  ? 'bg-red-50/50'
                                  : isNew
                                  ? 'bg-rose-50/30 hover:bg-rose-50/60'
                                  : 'hover:bg-slate-50/80'
                              }`}
                            >
                              {/* Checkbox */}
                              <td className="py-3.5 pl-4 pr-2 align-top">
                                <input
                                  type="checkbox"
                                  aria-label={`Select order ${order.id}`}
                                  data-testid={`select-order-${order.id}`}
                                  checked={isSelected}
                                  onChange={() =>
                                    setSelectedOrderIds((prev) =>
                                      toggleBulkOrderSelection(prev, order.id)
                                    )
                                  }
                                  className="w-4 h-4 rounded accent-red-600 cursor-pointer mt-0.5"
                                />
                              </td>

                              {/* Order ID & Time */}
                              <td className="py-3.5 px-3 align-top whitespace-nowrap">
                                <div className="font-mono font-black text-slate-900 text-sm">
                                  #{row.id}
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                                  <span>{row.timeLabel}</span>
                                  <span>•</span>
                                  <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-black text-[10px]">
                                    {row.paymentMethod}
                                  </span>
                                </div>
                              </td>

                              {/* Customer & Mobile */}
                              <td className="py-3.5 px-3 align-top whitespace-nowrap">
                                <div className="font-extrabold text-slate-900">
                                  {row.customerName}
                                </div>
                                <a
                                  href={`tel:${row.mobile}`}
                                  className="inline-flex items-center gap-1 text-red-600 hover:underline font-bold text-[11px] mt-0.5"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>+91 {row.mobile}</span>
                                </a>
                              </td>

                              {/* Fulfillment Type & Location */}
                              <td className="py-3.5 px-3 align-top min-w-[150px] max-w-[190px]">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                    row.orderType === 'delivery'
                                      ? 'bg-sky-100 text-sky-800'
                                      : 'bg-amber-100 text-amber-900'
                                  }`}
                                >
                                  {row.orderType === 'delivery' ? (
                                    <Bike className="w-3 h-3 shrink-0" />
                                  ) : (
                                    <Store className="w-3 h-3 shrink-0" />
                                  )}
                                  <span>{row.orderTypeLabel}</span>
                                </span>
                                <div
                                  className="text-[11px] text-slate-600 mt-1 line-clamp-2"
                                  title={row.locationSummary}
                                >
                                  {row.locationSummary}
                                </div>
                                {row.specialInstructions && (
                                  <div className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded mt-1 line-clamp-1">
                                    Note: {row.specialInstructions}
                                  </div>
                                )}
                              </td>

                              {/* Ordered Items Summary */}
                              <td className="py-3.5 px-3 align-top min-w-[175px] max-w-[230px]">
                                <div className="font-bold text-slate-900 leading-snug">
                                  {row.itemsText}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  {row.totalItemCount} item{row.totalItemCount > 1 ? 's' : ''}
                                </div>
                              </td>

                              {/* Total Bill */}
                              <td className="py-3.5 px-3 align-top whitespace-nowrap">
                                <span className="font-heading font-black text-base text-red-600">
                                  ₹{row.finalTotal}
                                </span>
                              </td>

                              {/* Status Badge & Quick Stage Switcher */}
                              <td className="py-3.5 px-3 align-top whitespace-nowrap">
                                <div>
                                  <span
                                    data-testid={`manager-order-status-${order.id}`}
                                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                                      order.status === 'received'
                                        ? 'bg-red-600 text-white'
                                        : order.status === 'preparing'
                                        ? 'bg-sky-100 text-sky-800'
                                        : order.status === 'out_for_delivery'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {row.statusLabel}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 mt-1.5">
                                  {ORDER_STATUS_SEQUENCE.map((st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => handleUpdateOrderStatus(order.id, st)}
                                      disabled={updatingOrderId === order.id || order.status === st}
                                      title={`Set status to ${st}`}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                                        order.status === st
                                          ? 'bg-slate-900 text-white'
                                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                      }`}
                                    >
                                      {st === 'received'
                                        ? 'New'
                                        : st === 'preparing'
                                        ? 'Cook'
                                        : st === 'out_for_delivery'
                                        ? 'Out'
                                        : 'Done'}
                                    </button>
                                  ))}
                                </div>
                              </td>

                              {/* Quick Actions */}
                              <td className="py-3.5 pl-3 pr-4 align-top text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  {row.nextStatus && row.nextActionLabel && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateOrderStatus(order.id, row.nextStatus!)
                                      }
                                      disabled={updatingOrderId === order.id}
                                      data-testid={`advance-order-${order.id}`}
                                      className="bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white px-2.5 py-1.5 rounded-lg font-extrabold text-[11px] transition-colors cursor-pointer"
                                    >
                                      {row.nextActionLabel}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handlePrintReceipt(order)}
                                    data-testid={`print-receipt-${order.id}`}
                                    aria-label={`Print Receipt for order ${order.id}`}
                                    title="Print Receipt"
                                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-600 text-sky-900 hover:text-white border border-sky-200 text-[11px] font-extrabold transition-colors cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>Print</span>
                                  </button>

                                  <a
                                    href={whatsappUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Send WhatsApp Ticket"
                                    aria-label={`WhatsApp Ticket for order ${order.id}`}
                                    className="inline-flex items-center justify-center p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 transition-colors"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  </a>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Printable Thermal Order Receipt Modal / Print View */}
            {activeReceipt && printingOrder && (
              <div
                data-testid="receipt-preview-modal"
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs"
              >
                <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
                  {/* Top Bar (Hidden when printing) */}
                  <div className="no-print px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-extrabold">
                      <Printer className="w-4 h-4 text-sky-400" />
                      <span>Order Receipt • {activeReceipt.orderId}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrintingOrder(null)}
                      data-testid="close-receipt-preview"
                      aria-label="Close receipt preview"
                      className="p-1 rounded-full text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Actual Printable Receipt Area */}
                  <div
                    id="printable-order-receipt"
                    data-testid="printable-order-receipt"
                    className="p-6 font-mono text-xs text-slate-900 space-y-3 bg-white"
                  >
                    <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-0.5">
                      <div className="font-heading font-black text-base tracking-tight text-slate-900">
                        {activeReceipt.shopTitle}
                      </div>
                      <div className="text-[11px] text-slate-600">{activeReceipt.shopSubtitle}</div>
                      <div className="text-[11px] font-bold text-slate-700">
                        Tel: {activeReceipt.shopPhone}
                      </div>
                    </div>

                    <div className="border-b border-dashed border-slate-300 pb-2.5 space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-500">ORDER NO:</span>
                        <span className="font-black text-slate-900">{activeReceipt.orderId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">DATE/TIME:</span>
                        <span className="font-semibold">{activeReceipt.formattedTimestamp}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">ORDER TYPE:</span>
                        <span className="font-bold">{activeReceipt.fulfillmentBadge}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">PAYMENT:</span>
                        <span className="font-bold">{activeReceipt.paymentMethodBadge}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">STATUS:</span>
                        <span className="font-bold uppercase">{activeReceipt.statusLabel}</span>
                      </div>
                    </div>

                    <div className="border-b border-dashed border-slate-300 pb-2.5 space-y-1 text-[11px]">
                      <div className="font-bold text-slate-900">
                        CUSTOMER: {activeReceipt.customerName}
                      </div>
                      <div className="text-slate-700">PHONE: {activeReceipt.customerPhone}</div>
                      <div className="text-slate-600 leading-snug">
                        ADDR: {activeReceipt.deliveryAddress}
                      </div>
                      {activeReceipt.specialInstructions && (
                        <div className="font-bold text-slate-900 pt-0.5">
                          NOTE: {activeReceipt.specialInstructions}
                        </div>
                      )}
                    </div>

                    <div className="border-b border-dashed border-slate-300 pb-2.5 space-y-1.5">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                        <span>ITEM (QTY)</span>
                        <span>AMOUNT</span>
                      </div>
                      {activeReceipt.lineItems.length > 0 ? (
                        activeReceipt.lineItems.map((line, i) => (
                          <div key={i} className="space-y-0.5">
                            <div className="flex justify-between font-bold text-slate-900">
                              <span>
                                {line.quantity}x {line.name}
                              </span>
                              <span>₹{line.lineTotal}</span>
                            </div>
                            {line.addonsText && (
                              <div className="text-[10px] text-slate-500 pl-3">
                                + {line.addonsText}
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="font-bold text-slate-900">
                          {activeReceipt.fallbackItemsSummary}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal</span>
                        <span>₹{activeReceipt.subtotal}</span>
                      </div>
                      {activeReceipt.discount > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>Discount</span>
                          <span>-₹{activeReceipt.discount}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>Delivery Charges</span>
                        <span>
                          {activeReceipt.deliveryFee === 0
                            ? 'FREE'
                            : `₹${activeReceipt.deliveryFee}`}
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline pt-2 border-t border-slate-900 text-sm font-black text-slate-900">
                        <span>TOTAL PAYABLE</span>
                        <span className="text-base text-red-600">₹{activeReceipt.finalTotal}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-dashed border-slate-300 text-center text-[10px] text-slate-500">
                      Thank you for ordering from Fresh Bites!
                    </div>
                  </div>

                  {/* Action Footer (Hidden when printing) */}
                  <div className="no-print px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPrintingOrder(null)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      data-testid="confirm-print-dialog-btn"
                      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Now</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
