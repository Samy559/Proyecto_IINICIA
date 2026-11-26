'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface CoursesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const COURSES = [
  {
    id: 1,
    title: 'Base de Datos',
    category: 'Cursos',
    badge: 'Free',
    image: '/course-base-de-datos.png',
    description: 'Diseño de esquemas relacionales, modelado entidad-relación, SQL avanzado y administración de bases de datos.',
  },
  {
    id: 2,
    title: 'Inter Comunicaciones',
    category: 'Cursos',
    badge: 'Free',
    image: '/course-inter-comunicaciones.png',
    description: 'Fundamentos de Inter Comunicaciones: Protocolos de Red, Transmisión de Datos y Convergencia Tecnológica.',
  },
  {
    id: 3,
    title: 'Certificación en Ciberseguridad y Redes',
    category: 'Certificaciones',
    badge: 'Free',
    image: '/course-inter-comunicaciones.png',
    description: 'Seguridad en redes, protocolos de comunicación segura y protección de infraestructura crítica.',
  },
  {
    id: 4,
    title: 'Diplomado en Arquitectura de Datos y Cloud',
    category: 'Diplomados',
    badge: 'Free',
    image: '/course-base-de-datos.png',
    description: 'Gestión integral de bases de datos distribuidas, almacenamiento en la nube y analítica empresarial.',
  },
];

export default function CoursesModal({ isOpen, onClose }: CoursesModalProps) {
  const [selectedFilter, setSelectedFilter] = useState('Todos');

  if (!isOpen) return null;

  const categories = ['Todos', 'Cursos', 'Certificaciones', 'Diplomados'];

  const filteredCourses =
    selectedFilter === 'Todos'
      ? COURSES
      : COURSES.filter((c) => c.category === selectedFilter);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div
        className="bg-white w-full max-w-4xl max-h-[90vh] rounded-lg shadow-2xl overflow-hidden flex flex-col border border-slate-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="p-6 sm:p-8 bg-[#121526] text-white flex justify-between items-start">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Todos nuestros cursos
            </h2>
            <p className="text-white/85 text-xs sm:text-sm mt-1.5">
              <strong>Tu formación IINICIA hoy.</strong> Impulsa tu carrera con educación digital de calidad.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white text-lg font-bold cursor-pointer"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
        </div>

        {/* Categories Bar */}
        <div className="px-6 py-3 bg-[#eaf4fc] border-b border-slate-200 flex gap-2 overflow-x-auto text-xs font-semibold">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedFilter(cat)}
              className={`px-4 py-2 rounded-full whitespace-nowrap transition-all cursor-pointer ${
                selectedFilter === cat
                  ? 'bg-[#0066ff] text-white shadow-2xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Courses Grid */}
        <div className="p-6 sm:p-8 overflow-y-auto max-h-[60vh]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                className="relative bg-white border border-[#e5e7eb] rounded-[4px] shadow-2xs flex flex-col"
              >
                <div className="absolute top-3 -left-2 z-20 select-none">
                  <div className="bg-[#4caf50] text-white text-xs font-semibold px-3 py-1">
                    {course.badge}
                  </div>
                  <div
                    className="w-0 h-0"
                    style={{
                      borderTop: '6px solid #2e7d32',
                      borderLeft: '8px solid transparent',
                    }}
                  />
                </div>

                <div className="relative w-full aspect-[316/200] overflow-hidden bg-[#062856]">
                  <Image
                    src={course.image}
                    alt={course.title}
                    fill
                    className="object-cover"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-[#0e1b2c] mb-2">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  <Link
                    href="/registro"
                    onClick={onClose}
                    className="block w-full text-center bg-[#428bca] hover:bg-[#357ebd] text-white text-xs font-medium py-2.5 rounded-[4px] transition"
                  >
                    Enroll Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
