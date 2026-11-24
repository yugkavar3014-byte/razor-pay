import React from 'react';
import {
  X,
  Headphones,
  Phone,
  MessageCircle,
  Clock,
  MapPin,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-12">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative max-w-lg mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 my-8">
        <div className="p-6 bg-gradient-to-r from-red-600 to-rose-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
              <Headphones className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-heading font-black text-xl text-white">Customer Support</h3>
              <p className="text-xs text-rose-100">Fresh Bites Help Desk • Ahmedabad</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-slate-600 text-sm leading-relaxed">
            Need urgent assistance with an ongoing order, delivery inquiry, or catering requirement? Our Ahmedabad team is ready to help you:
          </p>

          <div className="space-y-3">
            <a
              href="tel:9879840008"
              className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 hover:bg-red-50/50 border border-slate-200 transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-sm text-slate-900 group-hover:text-red-600">
                    Call Direct Hotline
                  </h4>
                  <p className="text-xs text-slate-500">+91 9879840008</p>
                </div>
              </div>
              <span className="text-xs font-bold text-red-600 bg-white px-3 py-1 rounded-full shadow-2xs">
                Call Now
              </span>
            </a>

            <a
              href="https://wa.me/919879840008?text=Hello%20Fresh%20Bites%20Support"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-sm text-slate-900 group-hover:text-emerald-700">
                    WhatsApp Chat Support
                  </h4>
                  <p className="text-xs text-slate-500">Fast instant messaging</p>
                </div>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-white px-3 py-1 rounded-full shadow-2xs">
                Chat
              </span>
            </a>
          </div>

          <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100 text-xs text-sky-900 space-y-1">
            <div className="flex items-center gap-2 font-bold">
              <Clock className="w-4 h-4 text-sky-600" />
              <span>Support Hours: 10:00 AM - 10:00 PM (Everyday)</span>
            </div>
            <p className="text-sky-700 pl-6">
              Shop Location: Fresh Bites, CG Road & SG Highway, Ahmedabad - 380009
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
