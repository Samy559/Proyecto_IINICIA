'use client';

import React, { useState } from 'react';
import IiniciaLogo from '@/components/IiniciaLogo';

export default function SiteFooter() {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      setSubscribed(true);
      setNewsletterEmail('');
    }
  };

  return (
    <footer className="bg-[#f4f5f7] pt-12 pb-16 px-6 sm:px-12 border-t border-slate-200/60">
      <div className="max-w-5xl mx-auto">
        {/* Newsletter Block ("Únete a nuestra comunidad") */}
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl sm:text-[42px] font-bold text-[#0e1726] tracking-tight">
            Únete a nuestra comunidad
          </h2>
          <p className="mt-4 text-xs sm:text-[13.5px] text-[#334155]">
            Introduzca su dirección de correo electrónico para obtener ofertas de nuestra plataforma.
          </p>

          <form
            onSubmit={handleSubscribe}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-2.5"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full sm:w-[310px] h-[46px] bg-white border border-[#dddddd] px-4 text-xs sm:text-sm text-slate-700 placeholder-slate-400 outline-none focus:border-[#0066ff] transition"
            />
            <button
              type="submit"
              className="h-[38px] px-8 rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-[11px] tracking-wider uppercase transition cursor-pointer shadow-xs"
            >
              SUBSCRIBE
            </button>
          </form>

          {subscribed && (
            <p className="mt-3 text-xs font-semibold text-emerald-600">
              ¡Gracias por suscribirte a nuestra comunidad!
            </p>
          )}
        </div>

        {/* Bottom 2-Column Info Section */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
          {/* Left Column: Logo between thin horizontal rules + Mission Statement */}
          <div className="md:col-span-5">
            <div className="border-t border-b border-white/90 py-2">
              <IiniciaLogo size="md" variant="dark" />
            </div>
            <p className="mt-4 text-xs sm:text-[13px] text-[#334155] leading-[1.7] max-w-sm">
              Tu educación comienza hoy, estés donde estés. El conocimiento que transforma tu vida
              está a tu alcance, en todo momento
            </p>
          </div>

          {/* Spacer Column */}
          <div className="hidden md:block md:col-span-4" />

          {/* Right Column: Contact Info */}
          <div className="md:col-span-3 border-t border-white/90 pt-4">
            <h3 className="text-base sm:text-[17px] font-bold text-[#1e293b] mb-4">
              Contact Info
            </h3>
            <div className="space-y-1.5 text-xs sm:text-[13px] text-[#334155] leading-relaxed">
              <p className="font-bold text-[#1e293b]">Address</p>
              <p>123 Fifth Avenue, New York, NY</p>
              <p>10160</p>
              <p className="font-bold text-[#1e293b] pt-1">Phone</p>
              <p>929-242-6868</p>
              <p className="font-bold text-[#1e293b] pt-1">Email</p>
              <p>contact@info.com</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

