'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import WhyChooseUsIllustration from '@/components/WhyChooseUsIllustration';

export default function UniversidadIiniciaPage() {
  return (
    <div className="min-h-screen bg-[#eaf4fc] text-slate-900 flex flex-col selection:bg-[#0066ff] selection:text-white">
      {/* Hero & Header */}
      <div className="relative bg-[#151828] text-white rounded-br-[80px] sm:rounded-br-[110px] md:rounded-br-[140px] overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/inicio-hero-bg.png"
            alt="Universidad IINICIA"
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#121526]/30" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-16 sm:pb-20">
          <SiteHeader />

          <div className="mt-8 sm:mt-10 text-center max-w-5xl mx-auto">
            <h1 className="text-[2.1rem] xs:text-4xl sm:text-6xl md:text-[74px] font-extrabold uppercase tracking-[0.02em] text-white leading-none select-none flex items-baseline justify-center gap-x-3 sm:gap-x-5 flex-wrap">
              <span>UNIVERSIDAD</span>
              <span className="inline-flex items-baseline">
                <span className="inline-flex flex-col items-center justify-end leading-none mr-[2px] relative -top-[0.02em]">
                  <span className="text-[0.38em] font-extrabold leading-none mb-[0.06em]">
                    2
                  </span>
                  <span className="inline-block w-[0.17em] h-[0.46em] bg-white" />
                </span>
                <span>NICIA</span>
              </span>
            </h1>

            <div className="mt-7 sm:mt-8 space-y-3 text-xs sm:text-sm md:text-[15.5px] font-normal text-white/95 max-w-2xl mx-auto">
              <p>Instituto de Innovación y Ciencias Aplicadas.</p>
              <p>El conocimiento que transforma tu vida está a tu alcance, en todo momento.</p>
            </div>

            <div className="mt-8 sm:mt-9">
              <Link
                href="/registro"
                className="inline-flex items-center justify-center rounded-full bg-[#0066ff] hover:bg-[#0052cc] active:scale-95 transition-all text-white font-bold tracking-wider uppercase text-[11px] sm:text-xs px-7 py-3 shadow-md"
              >
                COMIENZA AHORA
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Institutional Model */}
      <section className="bg-white py-16 px-6 sm:px-12">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#00406c] tracking-wide uppercase">
              NUESTRA UNIVERSIDAD
            </h2>
            <p className="text-slate-700 text-base sm:text-lg font-medium mt-5 mb-4">
              En IINICIA, tu aprendizaje se adapta a tu vida.
            </p>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Somos el Instituto de Innovación y Ciencias Aplicadas. Diseñamos una experiencia
              flexible para que puedas estudiar sin dejar de lado tus responsabilidades diarias.
              Aprende a tu ritmo, desde donde estés, y haz que cada día cuente mientras construyes
              tu futuro profesional.
            </p>
            <div className="mt-6">
              <Link
                href="/cursos"
                className="inline-flex items-center justify-center rounded-full bg-[#0066ff] hover:bg-[#0052cc] transition text-white font-bold tracking-wider uppercase text-xs px-8 py-3.5 shadow-sm"
              >
                VER OFERTA ACADÉMICA
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <WhyChooseUsIllustration />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

