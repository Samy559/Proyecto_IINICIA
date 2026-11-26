'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getCourseBySlug } from '@/data/coursesData';
import { getStudentProgressKey } from '@/data/accountsStore';

interface CourseCardProps {
  slug: string;
  title: string;
  image: string;
  badge?: string;
  href?: string;
}

export default function CourseCard({
  slug,
  title,
  image,
  badge = 'Free',
  href,
}: CourseCardProps) {
  const [progress, setProgress] = useState<number>(0);
  const [quizPassed, setQuizPassed] = useState<boolean>(false);
  const [isTeacher, setIsTeacher] = useState<boolean>(false);
  const [courseId, setCourseId] = useState<number>(1);

  useEffect(() => {
    try {
      const course = getCourseBySlug(slug);
      if (course) setCourseId(course.id);

      const rawUser = localStorage.getItem('user');
      let studentEmail = '';
      if (rawUser) {
        const parsedUser = JSON.parse(rawUser);
        studentEmail = parsedUser?.email || '';
        const role = String(parsedUser?.role || '').toUpperCase();
        if (['DOCENTE', 'PROFESOR'].includes(role)) {
          setIsTeacher(true);
          return;
        }
      }

      const totalLessons = course
        ? course.modules.reduce((acc, m) => acc + m.lessons.length, 0)
        : 4;
      const totalItems = totalLessons + 1;

      const raw =
        (studentEmail &&
          localStorage.getItem(getStudentProgressKey(studentEmail, slug))) ||
        localStorage.getItem(`iinicia_progress_${slug}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        const doneLessons = Array.isArray(parsed.completedLessons)
          ? parsed.completedLessons.length
          : 0;
        const passed = Boolean(parsed.quizPassed);
        const pct = Math.round(
          ((doneLessons + (passed ? 1 : 0)) / totalItems) * 100,
        );
        setProgress(pct);
        setQuizPassed(passed);
      }
    } catch {
      // ignore localStorage read errors
    }
  }, [slug]);

  const targetHref = isTeacher
    ? `/dashboard/curso/${courseId}`
    : href || `/cursos/${slug}`;

  return (
    <div className="relative bg-white border border-[#e5e7eb] rounded-[4px] shadow-[0_2px_6px_rgba(0,0,0,0.04)] flex flex-col group">
      {/* Green "Free" Corner Ribbon with 3D left fold matching Screenshots 2 & 5 */}
      <div className="absolute top-3 -left-2 z-20 select-none">
        <div className="bg-[#4caf50] text-white text-xs font-semibold px-3 py-1 shadow-xs">
          {isTeacher ? 'Vista Docente' : quizPassed ? 'Completado ✓' : badge}
        </div>
        <div
          className="w-0 h-0"
          style={{
            borderTop: '6px solid #2e7d32',
            borderLeft: '8px solid transparent',
          }}
        />
      </div>

      {/* Course Thumbnail (Clickable) */}
      <Link
        href={targetHref}
        className="relative w-full aspect-[316/240] overflow-hidden bg-[#062856] block"
      >
        <Image
          src={image}
          alt={title}
          fill
          className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
        />
      </Link>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <Link href={targetHref} className="hover:text-[#0066ff] transition">
            <h3 className="text-2xl sm:text-[25px] font-bold text-[#0e1b2c] tracking-tight mb-3">
              {title}
            </h3>
          </Link>

          {/* Show progress bar only for students who have started the course */}
          {!isTeacher && progress > 0 && (
            <div className="mb-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1">
                <span>Avance del curso</span>
                <span className="text-[#0066ff] font-bold">{progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#4caf50] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <Link
          href={targetHref}
          className="block w-full text-center bg-[#428bca] hover:bg-[#357ebd] text-white text-xs sm:text-[13px] font-medium py-2.5 rounded-[4px] transition shadow-2xs"
        >
          {isTeacher
            ? '👨‍🏫 Ver y Editar Alumnos del Curso'
            : quizPassed
            ? 'Ver Curso / Certificado'
            : progress > 0
            ? `Continuar Curso (${progress}%)`
            : 'Enroll Now'}
        </Link>
      </div>
    </div>
  );
}
