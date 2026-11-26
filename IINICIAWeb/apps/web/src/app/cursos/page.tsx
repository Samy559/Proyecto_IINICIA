'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import CourseCard from '@/components/CourseCard';
import { COURSES_CATALOG, CourseData, getAllCourses } from '@/data/coursesData';

export default function CursosPage() {
  const [coursesList, setCoursesList] = useState<CourseData[]>(COURSES_CATALOG);

  useEffect(() => {
    setCoursesList(getAllCourses());
  }, []);

  return (
    <div className="min-h-screen bg-[#eaf4fc] text-slate-900 flex flex-col selection:bg-[#0066ff] selection:text-white">
      {/* ─────────────────────────────────────────────────────────────
          HERO & NAVIGATION SECTION — PESTAÑA CURSOS (Única pestaña con las tarjetas de cursos)
      ───────────────────────────────────────────────────────────── */}
      <div className="relative bg-[#121526] text-white rounded-br-[80px] sm:rounded-br-[110px] md:rounded-br-[140px] overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/courses-hero-bg.png"
            alt="Todos nuestros cursos - IINICIA"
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
              Todos nuestros cursos
            </h1>
            <p className="mt-5 text-xs sm:text-sm md:text-[15px] text-white/95 md:pl-8">
              <strong className="font-bold">Tu formación IINICIA hoy.</strong> Impulsa tu carrera con educación digital de calidad.
            </p>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          CURSOS POPULARES & ¡EMPIEZA YA! SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="bg-[#eaf4fc] pt-12 pb-14 px-6 sm:px-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
            <h2 className="text-3xl sm:text-[36px] font-bold text-[#0e1b2c] tracking-tight shrink-0">
              Cursos populares
            </h2>

            <div className="hidden md:block w-[2px] h-16 bg-[#0274be] shrink-0" />

            <p className="text-xs sm:text-[14px] font-semibold text-[#1e293b] text-center leading-relaxed max-w-xl">
              En IINICIA impulsamos tu crecimiento con cursos prácticos y actualizados en tecnología,
              emprendimiento y habilidades digitales. Aprende a tu ritmo y transforma tu futuro hoy.
            </p>
          </div>

          <div className="mt-14 text-center">
            <div className="w-16 h-16 rounded-full bg-[#87ccf3] flex items-center justify-center mx-auto shadow-xs">
              <svg
                viewBox="0 0 24 24"
                className="w-7 h-7 fill-[#0052cc]"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M12 1L14.39 3.68L17.9 2.79L18.58 6.32L22.11 7L21.22 10.51L23.9 12.9L21.22 15.29L22.11 18.8L18.58 19.48L17.9 23.01L14.39 22.12L12 24.8L9.61 22.12L6.1 23.01L5.42 19.48L1.89 18.8L2.78 15.29L0.1 12.9L2.78 10.51L1.89 7L5.42 6.32L6.1 2.79L9.61 3.68L12 1Z" />
              </svg>
            </div>

            <h3 className="mt-4 text-xl sm:text-[22px] font-bold text-[#0e1b2c]">
              ¡Empieza ya!
            </h3>

            <p className="mt-4 text-xs sm:text-[13.5px] text-[#334155] max-w-4xl mx-auto leading-relaxed">
              Descubre nuevas oportunidades de aprendizaje desde el primer día. Comienza tu camino
              con cursos diseñados para transformar tu talento en acción y abrirte paso en el mundo
              digital.
            </p>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          COURSE CARDS GRID SECTION (Incluye todos los cursos creados por el Admin)
      ───────────────────────────────────────────────────────────── */}
      <section className="bg-white py-10 px-4 sm:px-8">
        <div className="max-w-[1040px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {coursesList.map((course) => (
              <CourseCard
                key={course.id}
                slug={course.slug}
                title={course.title}
                image={course.image}
                badge={course.badge}
                href={`/cursos/${course.slug}`}
              />
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
