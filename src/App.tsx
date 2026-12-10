import React, { useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { FoodProvider, useFood, ConfirmedOrder } from './context/FoodContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { MenuSection } from './components/MenuSection.tsx';
import { AboutSection } from './components/AboutSection.tsx';
import { WhyChooseUsSection } from './components/WhyChooseUsSection.tsx';
import { ReviewsSection } from './components/ReviewsSection.tsx';
import { ContactSection } from './components/ContactSection.tsx';
import { Footer } from './components/Footer.tsx';
import { SideNavDrawer } from './components/SideNavDrawer.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { FavouritesDrawer } from './components/FavouritesDrawer.tsx';
import { SearchModal } from './components/SearchModal.tsx';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { OrderConfirmationModal } from './components/OrderConfirmationModal.tsx';
import { SupportModal } from './components/SupportModal.tsx';
import { TrackOrderModal } from './components/TrackOrderModal.tsx';
import { StoreManagerModal } from './components/StoreManagerModal.tsx';
import { Check } from 'lucide-react';

const MainAppContent: React.FC = () => {
  const {
    isSearchOpen,
    setIsSearchOpen,
    notification,
    setActiveOrder,
  } = useFood();

  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isTrackOrderOpen, setIsTrackOrderOpen] = useState(false);
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<ConfirmedOrder | null>(null);

  const handleOrderSuccess = (order: ConfirmedOrder) => {
    setPlacedOrder(order);
    setActiveOrder(order);
    setIsConfirmationOpen(true);
  };

  const scrollToMenu = () => {
    const el = document.getElementById('menu');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-800 antialiased selection:bg-rose-500 selection:text-white">
      {/* Toast Notification Alert */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce duration-300">
          <div className="bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs sm:text-sm font-bold border border-slate-700">
            <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
            <span>{notification}</span>
          </div>
        </div>
      )}

      {/* Navigation Header */}
      <Navbar
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCheckout={() => setIsCheckoutOpen(true)}
        onOpenOrders={() => setIsTrackOrderOpen(true)}
        onOpenManager={() => setIsManagerOpen(true)}
      />

      {/* Main Body Content */}
      <main className="flex-1">
        <HeroSection
          onOrderNow={scrollToMenu}
          onExploreMenu={scrollToMenu}
        />
        <MenuSection />
        <WhyChooseUsSection />
        <AboutSection />
        <ReviewsSection />
        <ContactSection />
      </main>

      {/* Footer */}
      <Footer />

      {/* Drawers and Modals */}
      <SideNavDrawer
        onOpenOrders={() => setIsTrackOrderOpen(true)}
        onOpenSupport={() => setIsSupportOpen(true)}
        onOpenManager={() => setIsManagerOpen(true)}
      />
      <CartDrawer onProceedToCheckout={() => setIsCheckoutOpen(true)} />
      <FavouritesDrawer />
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderSuccess={handleOrderSuccess}
      />
      <OrderConfirmationModal
        isOpen={isConfirmationOpen}
        order={placedOrder}
        onClose={() => {
          setIsConfirmationOpen(false);
          setPlacedOrder(null);
        }}
        onTrackOrder={() => {
          setIsConfirmationOpen(false);
          setPlacedOrder(null);
          setIsTrackOrderOpen(true);
        }}
      />
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />
      <TrackOrderModal
        isOpen={isTrackOrderOpen}
        onClose={() => setIsTrackOrderOpen(false)}
      />
      <StoreManagerModal
        isOpen={isManagerOpen}
        onClose={() => setIsManagerOpen(false)}
        onOpen={() => setIsManagerOpen(true)}
      />
    </div>
  );
};

export default function App() {
  return (
    <FoodProvider>
      <MainAppContent />
      <Analytics />
    </FoodProvider>
  );
}
