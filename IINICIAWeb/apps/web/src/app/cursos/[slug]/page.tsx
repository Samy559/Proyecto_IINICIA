'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import IiniciaLogo from '@/components/IiniciaLogo';
import { getCourseBySlug, Lesson } from '@/data/coursesData';
import {
  getStudentProgressKey,
  syncStudentProgressFromClassroom,
} from '@/data/accountsStore';

type ActiveTab = 'lesson' | 'quiz' | 'certificate';

interface StoredCourseProgress {
  enrolled: boolean;
  completedLessons: string[];
  quizScore: number | null;
  quizPassed: boolean;
  notes: Record<string, string>;
  studentName?: string;
  studentEmail?: string;
  studentId?: string;
  completedAt?: string;
}

export default function CourseClassroomPage() {
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : 'base-de-datos';
  const course = getCourseBySlug(slug);

  const allLessons = useMemo<Lesson[]>(() => {
    if (!course) return [];
    return course.modules.flatMap((m) => m.lessons);
  }, [course]);

  const [enrolled, setEnrolled] = useState(true);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('lesson');
  const [activeLessonId, setActiveLessonId] = useState<string>('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [studentName, setStudentName] = useState('Estudiante IINICIA');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [completedAt, setCompletedAt] = useState<string>('');

  // Interactive Lab state
  const [labCode, setLabCode] = useState('');
  const [labExecuted, setLabExecuted] = useState(false);
  const [labFeedback, setLabFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Quiz state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [quizPassed, setQuizPassed] = useState(false);

  // Load user & progress from localStorage
  useEffect(() => {
    if (!course) return;
    const firstId = course.modules[0]?.lessons[0]?.id || '';
    setActiveLessonId(firstId);

    try {
      const storedUser = localStorage.getItem('user');
      let currentEmail = '';
      let currentId = '';
      let currentFullName = 'Estudiante IINICIA';

      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        currentEmail = parsedUser.email || '';
        currentId = parsedUser.id || '';
        if (parsedUser.firstName) {
          currentFullName = `${parsedUser.firstName} ${parsedUser.lastName || ''}`.trim();
        }
        setStudentEmail(currentEmail);
        setStudentId(currentId);
        setStudentName(currentFullName);
      }

      const perUserKey = currentEmail
        ? getStudentProgressKey(currentEmail, course.slug)
        : `iinicia_progress_${course.slug}`;

      const rawProgress =
        localStorage.getItem(perUserKey) ||
        localStorage.getItem(`iinicia_progress_${course.slug}`);

      if (rawProgress) {
        const parsed: StoredCourseProgress = JSON.parse(rawProgress);
        setEnrolled(parsed.enrolled ?? true);
        setCompletedLessons(parsed.completedLessons || []);
        setQuizScore(parsed.quizScore ?? null);
        setQuizPassed(parsed.quizPassed ?? false);
        setNotes(parsed.notes || {});
        if (parsed.studentName && !storedUser) setStudentName(parsed.studentName);
        if (parsed.completedAt) setCompletedAt(parsed.completedAt);

        // Sync existing progress right away into accountsStore so Teacher sees it immediately
        syncStudentProgressFromClassroom({
          studentEmail: currentEmail || parsed.studentEmail,
          studentId: currentId || parsed.studentId,
          studentName: currentFullName || parsed.studentName,
          courseSlug: course.slug,
          completedLessons: parsed.completedLessons || [],
          totalLessons: course.modules.reduce((acc, m) => acc + m.lessons.length, 0),
          quizScore: parsed.quizScore ?? null,
          quizPassed: parsed.quizPassed ?? false,
          completedAt: parsed.completedAt,
        });
      } else {
        const initial: StoredCourseProgress = {
          enrolled: true,
          completedLessons: [],
          quizScore: null,
          quizPassed: false,
          notes: {},
          studentEmail: currentEmail,
          studentId: currentId,
          studentName: currentFullName,
        };
        localStorage.setItem(perUserKey, JSON.stringify(initial));
        localStorage.setItem(`iinicia_progress_${course.slug}`, JSON.stringify(initial));
      }
    } catch (e) {
      console.error('Error loading course progress:', e);
    }
  }, [course]);

  const activeLesson = useMemo<Lesson | undefined>(() => {
    return allLessons.find((l) => l.id === activeLessonId) || allLessons[0];
  }, [allLessons, activeLessonId]);

  // Reset interactive lab code when switching lessons
  useEffect(() => {
    if (activeLesson?.interactivePrompt) {
      setLabCode(activeLesson.interactivePrompt.starterCode);
      setLabExecuted(false);
      setLabFeedback(null);
    }
  }, [activeLesson]);

  // Save helper that persists per-student progress AND syncs with the Teacher Panel in accountsStore
  const saveProgress = (updates: Partial<StoredCourseProgress>) => {
    if (!course) return;
    const nextState: StoredCourseProgress = {
      enrolled,
      completedLessons,
      quizScore,
      quizPassed,
      notes,
      studentName,
      studentEmail,
      studentId,
      completedAt,
      ...updates,
    };

    if (studentEmail) {
      localStorage.setItem(
        getStudentProgressKey(studentEmail, course.slug),
        JSON.stringify(nextState),
      );
    }
    localStorage.setItem(`iinicia_progress_${course.slug}`, JSON.stringify(nextState));

    syncStudentProgressFromClassroom({
      studentEmail,
      studentId,
      studentName: nextState.studentName || studentName,
      courseSlug: course.slug,
      completedLessons: nextState.completedLessons,
      totalLessons: allLessons.length,
      quizScore: nextState.quizScore,
      quizPassed: nextState.quizPassed,
      completedAt: nextState.completedAt,
    });
  };

  if (!course) {
    return (
      <div className="min-h-screen bg-[#eaf4fc] flex flex-col">
        <div className="bg-[#121526] text-white px-6 py-6">
          <div className="max-w-6xl mx-auto">
            <SiteHeader />
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <h1 className="text-3xl font-bold text-[#0e1b2c]">Curso no encontrado</h1>
          <p className="text-sm text-slate-600 mt-2">
            El curso solicitado no existe o fue movido.
          </p>
          <Link
            href="/cursos"
            className="mt-6 px-6 py-3 rounded-full bg-[#0066ff] text-white text-xs font-bold uppercase tracking-wider"
          >
            Volver a todos los cursos
          </Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const totalItems = allLessons.length + 1; // Lessons + Final Quiz
  const completedCount = completedLessons.length + (quizPassed ? 1 : 0);
  const progressPercent = Math.round((completedCount / totalItems) * 100);

  const currentLessonIndex = allLessons.findIndex((l) => l.id === activeLesson?.id);
  const prevLesson = currentLessonIndex > 0 ? allLessons[currentLessonIndex - 1] : null;
  const nextLesson =
    currentLessonIndex >= 0 && currentLessonIndex < allLessons.length - 1
      ? allLessons[currentLessonIndex + 1]
      : null;

  const handleToggleLessonComplete = (lessonId: string) => {
    const exists = completedLessons.includes(lessonId);
    const updated = exists
      ? completedLessons.filter((id) => id !== lessonId)
      : [...completedLessons, lessonId];
    setCompletedLessons(updated);
    saveProgress({ completedLessons: updated });
  };

  const handleCompleteAndContinue = () => {
    if (!activeLesson) return;
    let updated = completedLessons;
    if (!completedLessons.includes(activeLesson.id)) {
      updated = [...completedLessons, activeLesson.id];
      setCompletedLessons(updated);
      saveProgress({ completedLessons: updated });
    }

    if (nextLesson) {
      setActiveLessonId(nextLesson.id);
      setActiveTab('lesson');
      window.scrollTo({ top: 280, behavior: 'smooth' });
    } else {
      setActiveTab('quiz');
      window.scrollTo({ top: 280, behavior: 'smooth' });
    }
  };

  const handleRunLab = () => {
    if (!activeLesson?.interactivePrompt) return;
    const normalized = labCode.toLowerCase();
    const missingKeyword = activeLesson.interactivePrompt.expectedKeywords.find(
      (kw) => !normalized.includes(kw.toLowerCase())
    );

    if (missingKeyword) {
      setLabExecuted(false);
      setLabFeedback({
        ok: false,
        message: `Verifica tu comando: asegúrate de incluir "${missingKeyword.toUpperCase()}" en la instrucción.`,
      });
    } else {
      setLabExecuted(true);
      setLabFeedback({
        ok: true,
        message: activeLesson.interactivePrompt.successMessage,
      });
    }
  };

  const handleNoteChange = (text: string) => {
    if (!activeLesson) return;
    const updatedNotes = { ...notes, [activeLesson.id]: text };
    setNotes(updatedNotes);
    saveProgress({ notes: updatedNotes });
  };

  const handleSubmitQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    let correct = 0;
    course.finalQuiz.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctIndex) {
        correct++;
      }
    });
    const score = Math.round((correct / course.finalQuiz.length) * 100);
    const passed = score >= 70;
    const nowStr = new Date().toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    setQuizScore(score);
    setQuizPassed(passed);
    setQuizSubmitted(true);
    if (passed && !completedAt) {
      setCompletedAt(nowStr);
    }

    // When passing the final exam, mark all lessons in the course as completed so progress reaches 100%
    const finalCompletedLessons = passed
      ? allLessons.map((l) => l.id)
      : completedLessons;
    if (passed) {
      setCompletedLessons(finalCompletedLessons);
    }

    saveProgress({
      completedLessons: finalCompletedLessons,
      quizScore: score,
      quizPassed: passed,
      completedAt: passed ? completedAt || nowStr : completedAt,
    });
  };

  return (
    <div className="min-h-screen bg-[#eaf4fc] text-slate-900 flex flex-col selection:bg-[#0066ff] selection:text-white">
      {/* ─────────────────────────────────────────────────────────────
          HERO & NAVIGATION HEADER
      ───────────────────────────────────────────────────────────── */}
      <div className="relative bg-[#121526] text-white rounded-br-[70px] sm:rounded-br-[110px] overflow-hidden print:hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/courses-hero-bg.png"
            alt={course.title}
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#101324]/60" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-14">
          <SiteHeader />

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span className="bg-[#4caf50] text-white text-xs font-bold px-3 py-0.5 rounded-xs uppercase tracking-wider">
                  {course.badge}
                </span>
                <span className="bg-white/10 text-sky-300 text-xs font-semibold px-3 py-0.5 rounded-full">
                  {course.category} · {course.duration}
                </span>
                <span className="text-xs text-slate-300">{course.level}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-tight">
                {course.title}
              </h1>
              <p className="text-sm sm:text-base text-sky-200 font-medium mt-1">
                {course.fullTitle}
              </p>
              <p className="mt-3 text-xs sm:text-sm text-white/90 max-w-2xl leading-relaxed">
                {course.description}
              </p>
              <p className="mt-3 text-xs text-slate-300 font-medium">
                👨‍🏫 Docente titular: <span className="text-white">{course.instructor}</span>
              </p>
            </div>

            {/* Course Progress Card in Hero */}
            <div className="lg:col-span-4 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 text-white">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider mb-2">
                <span>Tu Avance del Curso</span>
                <span className="text-[#38bdf8] text-sm">{progressPercent}%</span>
              </div>
              <div className="w-full h-3 bg-slate-900/80 rounded-full overflow-hidden mb-3">
                <div
                  className="h-full bg-gradient-to-r from-[#0066ff] to-[#18a3e6] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-xs text-slate-200 mb-4">
                {completedLessons.length} de {allLessons.length} lecciones completadas ·{' '}
                {quizPassed ? 'Evaluación aprobada ✓' : 'Evaluación final pendiente'}
              </p>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('lesson')}
                  className="w-full py-2.5 px-4 rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  {completedLessons.length === 0 ? 'Comenzar Lección 1' : 'Continuar Aprendiendo'}
                </button>
                {quizPassed && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('certificate')}
                    className="w-full py-2 px-4 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    🎓 Ver mi Certificado Oficial
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MAIN INTERACTIVE CLASSROOM WORKSPACE
      ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT SIDEBAR: COURSE SYLLABUS & NAVIGATION */}
          <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden print:hidden">
            <div className="p-5 bg-[#0e1b2c] text-white flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Contenido del Curso</h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Selecciona una lección o evaluación
                </p>
              </div>
              <Link
                href="/cursos"
                className="text-xs text-sky-300 hover:text-white underline font-medium"
              >
                &larr; Catálogo
              </Link>
            </div>

            {/* Modules & Lessons List */}
            <div className="divide-y divide-slate-100">
              {course.modules.map((mod) => (
                <div key={mod.id} className="p-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0066ff] mb-1">
                    {mod.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mb-3">{mod.description}</p>

                  <div className="space-y-1.5">
                    {mod.lessons.map((lesson) => {
                      const isDone = completedLessons.includes(lesson.id);
                      const isCurrent = activeTab === 'lesson' && activeLesson?.id === lesson.id;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => {
                            setActiveLessonId(lesson.id);
                            setActiveTab('lesson');
                          }}
                          className={`w-full text-left p-3 rounded-lg border transition flex items-start gap-3 cursor-pointer ${
                            isCurrent
                              ? 'bg-[#eaf4fc] border-[#0066ff] text-[#0e1b2c]'
                              : 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-700'
                          }`}
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                              isDone
                                ? 'bg-emerald-500 text-white'
                                : isCurrent
                                ? 'bg-[#0066ff] text-white'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {isDone ? '✓' : lesson.type === 'lab' ? '⚡' : '📖'}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold leading-snug">{lesson.title}</p>
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                              <span>⏱ {lesson.duration}</span>
                              {lesson.type === 'lab' && (
                                <span className="bg-blue-100 text-[#0066ff] font-semibold px-1.5 py-0.2 rounded">
                                  Simulador Interactivo
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Final Exam & Certificate Buttons */}
              <div className="p-4 bg-slate-50 space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0e1b2c] mb-2">
                  Evaluación y Certificación
                </h3>

                <button
                  type="button"
                  onClick={() => setActiveTab('quiz')}
                  className={`w-full text-left p-3 rounded-lg border transition flex items-center justify-between cursor-pointer ${
                    activeTab === 'quiz'
                      ? 'bg-[#eaf4fc] border-[#0066ff] text-[#0e1b2c]'
                      : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        quizPassed ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'
                      }`}
                    >
                      {quizPassed ? '✓' : '📝'}
                    </span>
                    <div>
                      <p className="text-xs font-bold">Examen Final del Curso</p>
                      <p className="text-[10px] text-slate-500">
                        {course.finalQuiz.length} reactivos · Aprobación mínima: 70%
                      </p>
                    </div>
                  </div>
                  {quizScore !== null && (
                    <span
                      className={`text-xs font-extrabold px-2 py-0.5 rounded ${
                        quizPassed
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {quizScore}%
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('certificate')}
                  className={`w-full text-left p-3 rounded-lg border transition flex items-center justify-between cursor-pointer ${
                    activeTab === 'certificate'
                      ? 'bg-[#eaf4fc] border-[#0066ff] text-[#0e1b2c]'
                      : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#0066ff] text-white flex items-center justify-center text-xs">
                      🎓
                    </span>
                    <div>
                      <p className="text-xs font-bold">Certificado Digital I²NICIA</p>
                      <p className="text-[10px] text-slate-500">
                        {quizPassed
                          ? '¡Desbloqueado y listo para imprimir!'
                          : 'Aprueba el examen final para desbloquear'}
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </aside>

          {/* RIGHT MAIN AREA: LESSON / LAB / QUIZ / CERTIFICATE */}
          <div className="lg:col-span-8 space-y-6">
            {/* ─── TAB 1: ACTIVE LESSON & INTERACTIVE LAB ─── */}
            {activeTab === 'lesson' && activeLesson && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                {/* Lesson Top Bar */}
                <div className="p-6 sm:p-8 border-b border-slate-100 bg-gradient-to-r from-[#0e1b2c] to-[#162a45] text-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider bg-[#0066ff] px-3 py-1 rounded-full">
                      {activeLesson.type === 'lab' ? '⚡ Laboratorio Práctico' : '📖 Lección Teórico-Práctica'}
                    </span>
                    <span className="text-xs text-slate-300">
                      Duración estimada: {activeLesson.duration}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    {activeLesson.title}
                  </h2>
                  <p className="mt-2 text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {activeLesson.summary}
                  </p>
                </div>

                {/* Lesson Body */}
                <div className="p-6 sm:p-8 space-y-8">
                  {/* Paragraphs */}
                  <div className="space-y-4 text-slate-700 text-sm sm:text-[15px] leading-relaxed">
                    {activeLesson.content.map((para, idx) => (
                      <p key={idx} className="whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                  </div>

                  {/* Key Points Box */}
                  <div className="bg-[#eaf4fc] border-l-4 border-[#0066ff] p-5 rounded-r-xl">
                    <h3 className="text-sm font-extrabold text-[#0e1b2c] uppercase tracking-wide mb-3">
                      📌 Conceptos Clave de la Lección
                    </h3>
                    <ul className="space-y-2 text-xs sm:text-sm text-slate-800">
                      {activeLesson.keyPoints.map((kp, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-[#0066ff] font-bold">•</span>
                          <span>{kp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Code / Architecture Example if present */}
                  {activeLesson.codeExample && (
                    <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#0d1322] text-slate-100">
                      <div className="px-4 py-2.5 bg-[#161f33] border-b border-slate-800 flex items-center justify-between text-xs">
                        <span className="font-bold text-sky-400">
                          💻 {activeLesson.codeExample.title}
                        </span>
                        <span className="uppercase text-[10px] bg-white/10 px-2 py-0.5 rounded">
                          {activeLesson.codeExample.language}
                        </span>
                      </div>
                      <pre className="p-4 text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed text-sky-100">
                        <code>{activeLesson.codeExample.code}</code>
                      </pre>

                      {activeLesson.codeExample.outputHeaders &&
                        activeLesson.codeExample.outputRows && (
                          <div className="p-4 bg-slate-900 border-t border-slate-800">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-2">
                              Resultado / Estructura Generada:
                            </p>
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                  <tr className="border-b border-slate-700 text-slate-300">
                                    {activeLesson.codeExample.outputHeaders.map((h, i) => (
                                      <th key={i} className="py-1.5 px-3 font-bold">
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800 text-slate-200">
                                  {activeLesson.codeExample.outputRows.map((row, rIdx) => (
                                    <tr key={rIdx}>
                                      {row.map((cell, cIdx) => (
                                        <td key={cIdx} className="py-1.5 px-3 font-mono">
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                    </div>
                  )}

                  {/* Interactive Lab Simulator if present */}
                  {activeLesson.interactivePrompt && (
                    <div className="rounded-xl border-2 border-[#0066ff] bg-slate-950 text-white overflow-hidden shadow-md">
                      <div className="px-5 py-3 bg-[#0066ff] text-white flex items-center justify-between">
                        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider">
                          ⚡ {activeLesson.interactivePrompt.title}
                        </h3>
                        <span className="text-[11px] bg-white/20 px-2.5 py-0.5 rounded-full font-semibold">
                          Práctica en Vivo
                        </span>
                      </div>

                      <div className="p-5 space-y-4">
                        <p className="text-xs sm:text-sm text-slate-200">
                          {activeLesson.interactivePrompt.instruction}
                        </p>

                        <textarea
                          rows={4}
                          value={labCode}
                          onChange={(e) => setLabCode(e.target.value)}
                          className="w-full rounded-lg bg-[#0b101d] border border-slate-700 focus:border-sky-400 p-3.5 font-mono text-xs sm:text-sm text-emerald-300 outline-none"
                        />

                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={handleRunLab}
                            className="px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                          >
                            ▶ Ejecutar en Simulador
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLabCode(activeLesson.interactivePrompt!.starterCode);
                              setLabExecuted(false);
                              setLabFeedback(null);
                            }}
                            className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs text-slate-200 transition cursor-pointer"
                          >
                            Restablecer Código
                          </button>
                        </div>

                        {labFeedback && (
                          <div
                            className={`p-3.5 rounded-lg text-xs font-semibold border ${
                              labFeedback.ok
                                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                                : 'bg-red-950/80 border-red-500/60 text-red-300'
                            }`}
                          >
                            {labFeedback.message}
                          </div>
                        )}

                        {labExecuted && (
                          <div className="overflow-x-auto bg-[#0b101d] rounded-lg border border-slate-800 p-3">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="border-b border-slate-700 text-sky-400">
                                  {activeLesson.interactivePrompt.sampleOutputHeaders.map(
                                    (h, i) => (
                                      <th key={i} className="py-2 px-3 font-bold">
                                        {h}
                                      </th>
                                    )
                                  )}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800 text-slate-200 font-mono">
                                {activeLesson.interactivePrompt.sampleOutputRows.map(
                                  (row, rIdx) => (
                                    <tr key={rIdx}>
                                      {row.map((cell, cIdx) => (
                                        <td key={cIdx} className="py-2 px-3">
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  )
                                )}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Student Personal Notes */}
                  <div className="pt-4 border-t border-slate-200">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      📝 Mis Apuntes Personales de esta Lección (Guardado automático)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Escribe aquí tus notas, dudas o resúmenes de esta lección..."
                      value={notes[activeLesson.id] || ''}
                      onChange={(e) => handleNoteChange(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 focus:border-[#0066ff] p-3 text-xs sm:text-sm text-slate-700 outline-none bg-slate-50/60"
                    />
                  </div>

                  {/* Lesson Bottom Navigation & Completion Actions */}
                  <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      {prevLesson && (
                        <button
                          type="button"
                          onClick={() => setActiveLessonId(prevLesson.id)}
                          className="px-4 py-2.5 rounded-full border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                        >
                          &larr; Anterior
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleLessonComplete(activeLesson.id)}
                        className={`px-5 py-2.5 rounded-full text-xs font-bold transition cursor-pointer ${
                          completedLessons.includes(activeLesson.id)
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {completedLessons.includes(activeLesson.id)
                          ? '✓ Lección Completada'
                          : 'Marcar como Completada'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleCompleteAndContinue}
                      className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
                    >
                      {nextLesson
                        ? 'Completar y Siguiente Lección →'
                        : 'Completar e Ir al Examen Final →'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ─── TAB 2: FINAL EXAM (EVALUACIÓN FINAL) ─── */}
            {activeTab === 'quiz' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-6 sm:p-8 bg-[#0e1b2c] text-white">
                  <span className="text-[11px] font-bold uppercase tracking-wider bg-amber-500 text-slate-950 px-3 py-1 rounded-full">
                    📝 Evaluación Oficial del Curso
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold mt-3">
                    Examen Final: {course.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1">
                    Responde correctamente al menos el 70% de los reactivos para obtener tu
                    Certificado Digital de Universidad I²NICIA.
                  </p>
                </div>

                <form onSubmit={handleSubmitQuiz} className="p-6 sm:p-8 space-y-6">
                  {quizSubmitted && quizScore !== null && (
                    <div
                      className={`p-5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                        quizPassed
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-red-50 border-red-300 text-red-900'
                      }`}
                    >
                      <div>
                        <h3 className="text-lg font-extrabold">
                          {quizPassed
                            ? `¡Felicidades! Aprobaste con ${quizScore}% 🎉`
                            : `Obtuviste ${quizScore}%. Necesitas al menos 70% para aprobar.`}
                        </h3>
                        <p className="text-xs mt-1">
                          {quizPassed
                            ? 'Tu Certificado Oficial de Universidad I²NICIA ha sido generado y desbloqueado.'
                            : 'Revisa la retroalimentación de cada pregunta e inténtalo nuevamente.'}
                        </p>
                      </div>
                      {quizPassed && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('certificate')}
                          className="shrink-0 px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                        >
                          🎓 Ver Certificado
                        </button>
                      )}
                    </div>
                  )}

                  {course.finalQuiz.map((q, qIdx) => {
                    const userChoice = selectedAnswers[q.id];
                    return (
                      <div
                        key={q.id}
                        className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                      >
                        <p className="text-sm sm:text-base font-bold text-[#0e1b2c]">
                          {qIdx + 1}. {q.question}
                        </p>

                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = userChoice === optIdx;
                            const isCorrect = q.correctIndex === optIdx;
                            let optionStyle =
                              'bg-white border-slate-200 text-slate-700 hover:border-blue-400';

                            if (quizSubmitted) {
                              if (isCorrect) {
                                optionStyle =
                                  'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                              } else if (isSelected && !isCorrect) {
                                optionStyle = 'bg-red-50 border-red-400 text-red-800';
                              }
                            } else if (isSelected) {
                              optionStyle =
                                'bg-[#eaf4fc] border-[#0066ff] text-[#0e1b2c] font-semibold';
                            }

                            return (
                              <label
                                key={optIdx}
                                className={`flex items-start gap-3 p-3.5 rounded-lg border text-xs sm:text-sm cursor-pointer transition ${optionStyle}`}
                              >
                                <input
                                  type="radio"
                                  name={q.id}
                                  checked={isSelected}
                                  onChange={() => {
                                    setQuizSubmitted(false);
                                    setSelectedAnswers({ ...selectedAnswers, [q.id]: optIdx });
                                  }}
                                  className="mt-0.5 accent-[#0066ff]"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>

                        {quizSubmitted && (
                          <div className="mt-2 p-3 rounded-lg bg-blue-50/80 border border-blue-200 text-xs text-slate-700">
                            <strong className="text-[#0066ff]">Explicación:</strong>{' '}
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <div className="pt-4 flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab('lesson')}
                      className="px-5 py-2.5 rounded-full border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                    >
                      &larr; Volver a las Lecciones
                    </button>

                    <button
                      type="submit"
                      className="px-8 py-3 rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs uppercase tracking-wider transition shadow-md cursor-pointer"
                    >
                      Calificar Examen Ahora
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ─── TAB 3: OFFICIAL DIGITAL CERTIFICATE ─── */}
            {activeTab === 'certificate' && (
              <div className="space-y-6">
                {!quizPassed ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-3xl mx-auto">
                      🔒
                    </div>
                    <h2 className="text-2xl font-bold text-[#0e1b2c]">
                      Certificado Digital Pendiente de Desbloqueo
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                      Para obtener tu Certificado Oficial de <strong>{course.fullTitle}</strong>,
                      primero aprueba el Examen Final del curso con un puntaje mínimo de 70%.
                    </p>
                    <div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('quiz')}
                        className="px-7 py-3 rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                      >
                        Ir al Examen Final &rarr;
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Controls Bar (hidden when printing) */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <label className="text-xs font-bold text-slate-700 shrink-0">
                          Nombre en el Certificado:
                        </label>
                        <input
                          type="text"
                          value={studentName}
                          onChange={(e) => {
                            setStudentName(e.target.value);
                            saveProgress({ studentName: e.target.value });
                          }}
                          className="border border-slate-300 rounded px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-[#0066ff] w-full sm:w-64"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer shadow-xs"
                      >
                        🖨️ Imprimir / Descargar PDF
                      </button>
                    </div>

                    {/* Certificate Canvas */}
                    <div className="bg-white border-[10px] border-[#0e1b2c] rounded-lg p-8 sm:p-12 shadow-xl relative overflow-hidden text-center">
                      <div className="border-2 border-[#18a3e6]/40 p-6 sm:p-10 rounded">
                        <div className="flex justify-center mb-4">
                          <IiniciaLogo size="lg" variant="dark" />
                        </div>

                        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#0066ff] mt-4">
                          Certificado Oficial de Acreditación Académica
                        </p>

                        <p className="text-xs sm:text-sm text-slate-500 mt-4">
                          El Instituto de Innovación y Ciencias Aplicadas otorga el presente
                          reconocimiento a:
                        </p>

                        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0e1b2c] tracking-tight my-5 border-b-2 border-slate-200 pb-3 inline-block px-8">
                          {studentName}
                        </h2>

                        <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                          Por haber acreditado satisfactoriamente los módulos teóricos,
                          laboratorios prácticos y la evaluación final del curso:
                        </p>

                        <h3 className="text-xl sm:text-2xl font-extrabold text-[#0066ff] mt-3">
                          {course.fullTitle}
                        </h3>

                        <p className="text-xs text-slate-500 mt-2">
                          Duración curricular: <strong>{course.duration}</strong> · Calificación
                          obtenida: <strong>{quizScore}%</strong>
                        </p>

                        <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end text-xs text-slate-600">
                          <div>
                            <p className="font-bold text-[#0e1b2c]">{course.instructor}</p>
                            <p className="text-[11px] text-slate-400">Coordinación Académica</p>
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="w-14 h-14 rounded-full bg-[#eaf4fc] border-2 border-[#18a3e6] flex items-center justify-center text-[#0066ff] font-black text-xs">
                              I²NICIA
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1">
                              Folio: IIN-{course.id}026-{quizScore}
                            </p>
                          </div>

                          <div>
                            <p className="font-bold text-[#0e1b2c]">
                              {completedAt || 'Noviembre 2026'}
                            </p>
                            <p className="text-[11px] text-slate-400">Fecha de Emisión</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <div className="print:hidden">
        <SiteFooter />
      </div>
    </div>
  );
}

