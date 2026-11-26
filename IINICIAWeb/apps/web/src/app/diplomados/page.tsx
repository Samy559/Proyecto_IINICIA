'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function DiplomadosPage() {
  return (
    <div className="min-h-screen bg-[#eaf4fc] text-slate-900 flex flex-col selection:bg-[#0066ff] selection:text-white">
      {/* Hero & Header */}
      <div className="relative bg-[#121526] text-white rounded-br-[80px] sm:rounded-br-[110px] md:rounded-br-[140px] overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/courses-hero-bg.png"
            alt="Diplomados - IINICIA"
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#101324]/35" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-20 sm:pb-28">
          <SiteHeader />

          <div className="mt-12 sm:mt-16 md:pl-[165px]">
            <h1 className="text-4xl sm:text-5xl md:text-[62px] font-bold text-white tracking-tight leading-tight">
              Diplomados
            </h1>
            <p className="mt-5 text-xs sm:text-sm md:text-[15px] text-white/95 md:pl-8">
              <strong className="font-bold">Tu formación IINICIA hoy.</strong> Especialízate con nuestros programas ejecutivos en innovación y ciencias aplicadas.
            </p>
          </div>
        </div>
      </div>

      {/* Info Section (Sin tarjetas de cursos) */}
      <section className="bg-[#eaf4fc] pt-14 pb-16 px-6 sm:px-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
            <h2 className="text-3xl sm:text-[36px] font-bold text-[#0e1b2c] tracking-tight shrink-0">
              Diplomados IINICIA
            </h2>
            <div className="hidden md:block w-[2px] h-16 bg-[#0274be] shrink-0" />
            <p className="text-xs sm:text-[14px] font-semibold text-[#1e293b] text-center leading-relaxed max-w-xl">
              Programas de actualización y especialización superior diseñados por expertos para
              impulsar tu desarrollo profesional a tu propio ritmo.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 px-6 sm:px-12 text-center">
        <div className="max-w-2xl mx-auto space-y-4">
          <h3 className="text-2xl font-bold text-[#0e1b2c]">
            Formación Continua de Alto Nivel
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Nuestros diplomados integran módulos teóricos y laboratorios prácticos acompañados por
            tutores especializados del Instituto de Innovación y Ciencias Aplicadas.
          </p>
          <div className="pt-4">
            <Link
              href="/cursos"
              className="inline-flex items-center justify-center rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs tracking-wider uppercase px-8 py-3.5 transition shadow-sm"
            >
              VER CURSOS DISPONIBLES
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
