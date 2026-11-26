'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import WhyChooseUsIllustration from '@/components/WhyChooseUsIllustration';

export default function InicioPage() {
  return (
    <div className="min-h-screen bg-[#eaf4fc] text-slate-900 flex flex-col selection:bg-[#0066ff] selection:text-white">
      {/* ─────────────────────────────────────────────────────────────
          HERO & NAVIGATION SECTION — PESTAÑA INICIO
          Matches uploaded Inicio screenshot (media_1794232885969_5f579cf3.jpg)
      ───────────────────────────────────────────────────────────── */}
      <div className="relative bg-[#151828] text-white rounded-br-[80px] sm:rounded-br-[110px] md:rounded-br-[140px] overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/inicio-hero-bg.png"
            alt="Universidad IINICIA - Inicio"
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#121526]/25" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-16 sm:pb-20">
          <SiteHeader />

          <div className="mt-7 sm:mt-9 text-center max-w-5xl mx-auto">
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
              <p>Tu educación comienza hoy, estés donde estés.</p>
              <p>El conocimiento que transforma tu vida está a tu alcance, en todo momento.</p>
            </div>

            <div className="mt-8 sm:mt-9">
              <Link
                href="/cursos"
                className="inline-flex items-center justify-center rounded-full bg-[#0066ff] hover:bg-[#0052cc] active:scale-95 transition-all text-white font-bold tracking-wider uppercase text-[11px] sm:text-xs px-7 py-3 shadow-md"
              >
                COMIENZA AHORA
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TODOS NUESTROS CURSOS CALLOUT SECTION (Light Blue #eaf4fc)
          Sin tarjetas de cursos aquí (los cursos solo salen en la pestaña Cursos)
      ───────────────────────────────────────────────────────────── */}
      <section className="bg-[#eaf4fc] pt-12 pb-14 px-6 sm:px-12">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0e1b2c] tracking-tight">
              Todos nuestros cursos
            </h2>
            <div className="flex items-stretch gap-4 mt-5">
              <div className="w-1 bg-[#0066ff] shrink-0" />
              <p className="text-[#334155] text-sm sm:text-base leading-relaxed">
                Impulsa tu futuro con aprendizaje de excelencia. ¡Confía en los expertos y alcanza
                tus metas con nosotros!
              </p>
            </div>
          </div>

          <Link
            href="/cursos"
            className="inline-flex items-center justify-center rounded-full bg-[#0066ff] hover:bg-[#0052cc] transition text-white font-bold tracking-wider uppercase text-xs px-8 py-3.5 shadow-sm shrink-0"
          >
            VER TODOS LOS CURSOS
          </Link>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          EXPERIENCIA, CERTIFICACIÓN Y EVALUACIÓN SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="relative bg-[#09111c] text-white py-20 px-6 sm:px-12 overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
          <Image
            src="/inicio-hero-bg.png"
            alt="Fondo Universidad IINICIA"
            fill
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-[#09111c]/85 z-0" />

        <div className="relative z-10 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12 text-center items-start">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-white mb-4">
              Experiencia
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Transforma teoría en práctica con proyectos que simulan situaciones reales del
              entorno laboral actual.
            </p>
          </div>

          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-white mb-4">
              Certificación
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Obtén certificados digitales por cada curso completado, válidos para enriquecer tu
              currículum y fortalecer tu perfil profesional.
            </p>
            <div className="mt-7">
              <Link
                href="/cursos"
                className="inline-flex items-center justify-center rounded-full bg-[#0066ff] hover:bg-[#0052cc] transition text-white font-bold tracking-wider uppercase text-xs px-8 py-3.5 shadow-md"
              >
                COMIENZA AHORA
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-white mb-4">
              Evaluación
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Contenidos alineados al plan de estudios oficial, impartidos por expertos en cada
              materia y disponibles 24/7 para que aprendas a tu ritmo.
            </p>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          ¿POR QUÉ ELEGIRNOS? SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="bg-white py-20 px-6 sm:px-12">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#00406c] tracking-wide uppercase">
              ¿POR QUÉ ELEGIRNOS?
            </h2>
            <p className="text-slate-700 text-base sm:text-lg font-medium mt-5 mb-4">
              En IINICIA, tu aprendizaje se adapta a tu vida.
            </p>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Diseñamos una experiencia flexible para que puedas estudiar sin dejar de lado tus
              responsabilidades diarias. Aprende a tu ritmo, desde donde estés, y haz que cada día
              cuente mientras construyes tu futuro profesional.
            </p>
          </div>

          <div className="flex justify-center">
            <WhyChooseUsIllustration />
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          TESTIMONIALS SECTION (4.8 Google Reviews + Emma Hart)
      ───────────────────────────────────────────────────────────── */}
      <section className="bg-[#eaf4fc] py-16 px-6 sm:px-12">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl text-[#1e3a5f] font-bold leading-snug mb-6">
              Contamos con la confianza de miles de estudiantes y tutores
            </h2>

            <div className="flex items-center justify-center md:justify-start gap-4">
              <span className="font-black text-6xl text-[#162d4a] leading-none">
                4.8
              </span>
              <div>
                <div className="flex items-center gap-1 text-[#0066ff] text-xl leading-none">
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                </div>
                <div className="text-[#1e3a5f] text-sm font-semibold mt-1">
                  <p>Google Reviews</p>
                  <p>2,394 valoraciones</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xs border border-blue-100/60">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden shadow-xs mb-4 border border-slate-100">
              <Image
                src="/emma-hart.jpg"
                alt="Emma Hart - Estudiante IINICIA"
                fill
                className="object-cover"
              />
            </div>
            <p className="text-slate-700 text-sm leading-relaxed mb-4">
              &ldquo;Estudiar en IINICIA ha sido una excelente decisión. La flexibilidad y el apoyo
              constante hacen que realmente valga la pena. La recomiendo totalmente.&rdquo;
            </p>
            <h4 className="font-bold text-slate-900 text-sm">Emma Hart</h4>
            <div className="flex items-center gap-1 text-[#0066ff] text-xs mt-2">
              <span>★</span>
              <span>★</span>
              <span>★</span>
              <span>★</span>
              <span>★</span>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
