'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import ProtectedRoute from '@/components/ProtectedRoute';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { COURSES_CATALOG, getCourseById } from '@/data/coursesData';
import {
  getInstitutionalAccounts,
  InstitutionalAccount,
  StudentCourseRecord,
  updateStudentAccountByTeacher,
} from '@/data/accountsStore';

const stripHtmlSafe = (rawHtml?: string | null): string => {
  if (!rawHtml) return '';
  return String(rawHtml)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
};

export default function DetalleCursoMoodlePage() {
  const params = useParams();
  const rawId = typeof params?.id === 'string' ? params.id : '1';
  const courseId = parseInt(rawId, 10) || 1;

  const [user, setUser] = useState<any>(null);
  const [contents, setContents] = useState<any[]>([]);
  const [gradesData, setGradesData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [apiNotice, setApiNotice] = useState('');

  // Teacher Student Management state for this Course
  const [studentsList, setStudentsList] = useState<InstitutionalAccount[]>([]);
  const [selectedStudent, setSelectedStudent] =
    useState<InstitutionalAccount | null>(null);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editMatricula, setEditMatricula] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editProgress, setEditProgress] = useState<number>(0);
  const [editGrade, setEditGrade] = useState<string>('');
  const [editStatus, setEditStatus] = useState<
    'EN_CURSO' | 'APROBADO' | 'REPROBADO'
  >('EN_CURSO');
  const [editFeedback, setEditFeedback] = useState('');
  const [teacherBanner, setTeacherBanner] = useState('');

  const catalogMatch = getCourseById(courseId) || COURSES_CATALOG[0];

  const loadStudentsForCourse = () => {
    const all = getInstitutionalAccounts().filter(
      (a) => a.role === 'ESTUDIANTE',
    );
    setStudentsList(all);
  };

  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    const parsedUser = rawUser ? JSON.parse(rawUser) : null;
    setUser(parsedUser);
    loadStudentsForCourse();

    const moodleUserId = parsedUser?.moodleUserId || 2;
    const token = localStorage.getItem('accessToken') || '';
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    async function fetchMoodleCourseData() {
      setLoading(true);
      try {
        const [contentsRes, gradesRes] = await Promise.allSettled([
          axios.get(`http://localhost:4000/api/courses/${courseId}/contents`, {
            headers,
          }),
          axios.get(
            `http://localhost:4000/api/courses/${courseId}/grades?moodleUserId=${moodleUserId}`,
            { headers },
          ),
        ]);

        if (
          contentsRes.status === 'fulfilled' &&
          Array.isArray(contentsRes.value.data) &&
          contentsRes.value.data.length > 0
        ) {
          setContents(contentsRes.value.data);
        } else {
          setContents(
            catalogMatch.modules.map((mod, idx) => ({
              id: idx + 1,
              section: idx + 1,
              name: mod.title,
              summary: mod.description,
              modules: mod.lessons.map((les, lIdx) => ({
                id: (idx + 1) * 100 + lIdx,
                name: les.title,
                modname: les.type === 'lab' ? 'assign' : 'resource',
                description: les.summary,
                url: `/cursos/${catalogMatch.slug}`,
                pdfFiles: [
                  {
                    filename: `Guia_${les.id.toUpperCase()}_IINICIA.pdf`,
                    filesize: 425984,
                    fileurl: `/cursos/${catalogMatch.slug}`,
                  },
                ],
                links: [
                  {
                    title: `Material: ${les.title}`,
                    url: `/cursos/${catalogMatch.slug}`,
                  },
                ],
              })),
            })),
          );
        }

        // Resolver siempre el progreso real y unificado del alumno en el Aula Virtual + Calificación Docente
        const allAccs = getInstitutionalAccounts();
        const matchingAcc = allAccs.find(
          (a) =>
            a.email?.toLowerCase() === parsedUser?.email?.toLowerCase() ||
            a.id === parsedUser?.id ||
            (parsedUser?.matricula &&
              a.matricula?.toLowerCase() === parsedUser?.matricula?.toLowerCase()),
        );
        const teacherRecord = matchingAcc?.courseGrades?.[catalogMatch.slug];

        const perUserProgRaw = parsedUser?.email
          ? localStorage.getItem(
              `iinicia_progress_${parsedUser.email.trim().toLowerCase()}_${catalogMatch.slug}`,
            )
          : null;
        const localProgRaw =
          perUserProgRaw ||
          localStorage.getItem(`iinicia_progress_${catalogMatch.slug}`);
        const localProg = localProgRaw ? JSON.parse(localProgRaw) : null;
        const completedCount =
          teacherRecord?.completedLessons?.length ||
          localProg?.completedLessons?.length ||
          0;
        const totalLessons = catalogMatch.modules.reduce(
          (acc, m) => acc + m.lessons.length,
          0,
        );
        const quizPassed = Boolean(
          teacherRecord?.quizPassed ||
            localProg?.quizPassed ||
            teacherRecord?.status === 'APROBADO',
        );
        const localScore =
          teacherRecord?.grade ?? localProg?.quizScore ?? null;
        const localPct = Math.max(
          teacherRecord?.progress ?? 0,
          quizPassed ? 100 : 0,
          totalLessons > 0
            ? Math.round(
                ((completedCount + (quizPassed ? 1 : 0)) / (totalLessons + 1)) *
                  100,
              )
            : 0,
        );

        const moodleData =
          gradesRes.status === 'fulfilled' ? gradesRes.value.data : null;
        const moodlePct = moodleData?.progressPercentage ?? 0;

        // Usar siempre el mayor avance real entre el Aula Interactiva y Moodle para que nunca marque 0% si el alumno ya avanzó o aprobó
        if (moodleData && moodlePct > localPct && localPct === 0) {
          setGradesData(moodleData);
        } else {
          const pct = Math.max(localPct, moodlePct);
          const score = localScore;

          setGradesData({
            courseId,
            moodleUserId,
            progressPercentage: pct,
            completedActivities:
              pct >= 100
                ? totalLessons + 1
                : completedCount + (score !== null ? 1 : 0),
            totalActivities: totalLessons + 1,
            courseTotal: {
              gradeformatted:
                score !== null ? `${score}.00` : pct >= 100 ? '100.00' : '-',
              grademax: 100,
              percentageformatted:
                score !== null
                  ? `${score}%`
                  : pct >= 100
                  ? '100%'
                  : 'Pendiente',
            },
            gradeItems: [
              ...catalogMatch.modules.flatMap((m) =>
                m.lessons.map((l, i) => {
                  const done =
                    localProg?.completedLessons?.includes(l.id) ||
                    teacherRecord?.completedLessons?.includes(l.id) ||
                    pct >= 100;
                  return {
                    id: `item-${l.id}-${i}`,
                    itemname: l.title,
                    itemmodule: l.type === 'lab' ? 'assign' : 'lesson',
                    gradeformatted: done ? '100.00' : '-',
                    grademax: 100,
                    percentageformatted: done ? '100%' : '0%',
                    status: done ? 'CALIFICADO' : 'PENDIENTE',
                    feedback: done
                      ? 'Actividad completada satisfactoriamente.'
                      : 'Pendiente de realizar.',
                  };
                }),
              ),
              {
                id: 'item-final-exam',
                itemname: `Evaluación Final y Calificación Docente: ${catalogMatch.title}`,
                itemmodule: 'quiz',
                gradeformatted:
                  score !== null ? `${score}.00` : pct >= 100 ? '100.00' : '-',
                grademax: 100,
                percentageformatted:
                  score !== null ? `${score}%` : pct >= 100 ? '100%' : '-',
                status:
                  score !== null || pct >= 100 ? 'CALIFICADO' : 'PENDIENTE',
                feedback:
                  teacherRecord?.feedback ||
                  (score !== null || pct >= 100
                    ? 'Evaluación final acreditada.'
                    : 'Pendiente de evaluación.'),
              },
            ],
          });
        }
      } catch {
        setApiNotice(
          'Mostrando datos sincronizados del curso institucional IINICIA.',
        );
      } finally {
        setLoading(false);
      }
    }

    fetchMoodleCourseData();
  }, [courseId, catalogMatch]);

  const userRole = String(user?.role || '').toUpperCase();
  const isTeacher = ['DOCENTE', 'PROFESOR'].includes(userRole);
  const isAdmin = ['ADMIN', 'ADMIN_ACADEMICO', 'SUPERADMIN'].includes(userRole);
  const isStaff = isTeacher || isAdmin;

  const enrolledStudentsInCourse = studentsList.filter((stu) =>
    (stu.enrolledCourses || []).includes(catalogMatch.slug),
  );

  const handleSelectStudentToEdit = (stu: InstitutionalAccount) => {
    const rec: StudentCourseRecord = stu.courseGrades?.[catalogMatch.slug] || {
      progress: 0,
      grade: null,
      status: 'EN_CURSO',
      feedback: '',
    };
    setSelectedStudent(stu);
    setEditFirstName(stu.firstName);
    setEditLastName(stu.lastName);
    setEditMatricula(stu.matricula || stu.email.split('@')[0]);
    setEditPassword('');
    setEditProgress(rec.progress ?? 0);
    setEditGrade(rec.grade !== null && rec.grade !== undefined ? String(rec.grade) : '');
    setEditStatus(rec.status || 'EN_CURSO');
    setEditFeedback(rec.feedback || '');
    setTeacherBanner('');
  };

  const handleSaveStudentCourseData = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    const numericGrade =
      editGrade.trim() !== ''
        ? Math.max(0, Math.min(100, Number(editGrade)))
        : null;
    const numericProgress = Math.max(
      0,
      Math.min(100, Number(editProgress) || 0),
    );

    const updated = updateStudentAccountByTeacher(selectedStudent.id, {
      firstName: editFirstName,
      lastName: editLastName,
      matricula: editMatricula,
      password: editPassword.trim() ? editPassword.trim() : undefined,
      courseSlug: catalogMatch.slug,
      courseRecord: {
        progress: numericProgress,
        grade: numericGrade,
        status: editStatus,
        feedback: editFeedback.trim(),
      },
    });

    loadStudentsForCourse();
    if (updated) {
      setSelectedStudent(updated);
      setTeacherBanner(
        `¡Datos y calificación de ${updated.firstName} ${updated.lastName} (${updated.email}) guardados exitosamente en el curso ${catalogMatch.title}!`,
      );
    }
  };

  const handleToggleStudentEnrollmentInCourse = (
    stu: InstitutionalAccount,
    enroll: boolean,
  ) => {
    const current = stu.enrolledCourses || [];
    const next = enroll
      ? Array.from(new Set([...current, catalogMatch.slug]))
      : current.filter((s) => s !== catalogMatch.slug);

    updateStudentAccountByTeacher(stu.id, {
      enrolledCourses: next,
    });
    loadStudentsForCourse();
    setTeacherBanner(
      enroll
        ? `Alumno ${stu.firstName} ${stu.lastName} (${stu.email}) inscrito en ${catalogMatch.title}.`
        : `Alumno ${stu.firstName} ${stu.lastName} dado de baja de ${catalogMatch.title}.`,
    );
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#f1f5f9] text-slate-900 flex flex-col">
        {/* Top Institutional Header */}
        <div className="bg-[#1E3A8A] text-white rounded-br-[70px] overflow-hidden shadow-md">
          <div className="max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-12">
            <SiteHeader />

            <div className="mt-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-3 py-0.5 rounded-full bg-white/15 text-sky-200 text-xs font-bold uppercase tracking-wider">
                    {isStaff
                      ? `👨‍🏫 Gestión Docente de la Materia · Curso #${courseId}`
                      : `Detalle Académico Moodle · Curso #${courseId}`}
                  </span>
                  {isStaff ? (
                    <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                      {enrolledStudentsInCourse.length} Alumnos Inscritos
                    </span>
                  ) : (
                    <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                      {gradesData?.progressPercentage ?? 0}% de Avance
                    </span>
                  )}
                </div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  {catalogMatch.fullTitle}
                </h1>
                <p className="text-xs sm:text-sm text-blue-100 mt-1.5 max-w-2xl">
                  {isStaff
                    ? 'Panel exclusivo del Maestro para consultar y editar los datos personales, matrícula, porcentaje de avance, calificaciones y retroalimentación de los alumnos inscritos en esta materia.'
                    : catalogMatch.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 shrink-0">
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  &larr; Volver al Dashboard
                </Link>
                <a
                  href={`http://localhost:8080/course/view.php?id=${
                    courseId === 1 ? 3 : courseId === 2 ? 4 : courseId
                  }`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 rounded-full bg-[#18a3e6] hover:bg-sky-500 text-white text-xs font-extrabold uppercase tracking-wider transition shadow-sm"
                >
                  🌐 Ver este Curso en Moodle (8080)
                </a>
                {!isTeacher && (
                  <Link
                    href={`/cursos/${catalogMatch.slug}`}
                    className="px-6 py-2.5 rounded-full bg-[#0066ff] hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider transition shadow-md"
                  >
                    ⚡ Ir al Aula y Simulador Interactivo &rarr;
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Body */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 space-y-10">
          {apiNotice && (
            <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-[#1E3A8A] font-medium">
              {apiNotice}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              SECCIÓN EXCLUSIVA PARA EL MAESTRO (DOCENTE / PROFESOR) Y ADMIN:
              VER Y EDITAR LOS DATOS Y CALIFICACIONES DE SUS ALUMNOS EN EL CURSO
          ───────────────────────────────────────────────────────────── */}
          {isStaff && (
            <section className="bg-white rounded-2xl border-2 border-[#1E3A8A] shadow-sm overflow-hidden">
              <div className="p-6 bg-[#1E3A8A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold uppercase tracking-wider mb-1">
                    Control Docente del Curso
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold">
                    👨‍🏫 Alumnos Inscritos en {catalogMatch.title} (
                    {enrolledStudentsInCourse.length})
                  </h2>
                  <p className="text-xs text-blue-100 mt-0.5">
                    Selecciona a cualquier alumno para ver o editar su nombre, matrícula,
                    contraseña, porcentaje de avance, calificación y retroalimentación.
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                {teacherBanner && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-bold">
                    {teacherBanner}
                  </div>
                )}

                {/* Panel de Edición del Alumno Seleccionado */}
                {selectedStudent && (
                  <form
                    onSubmit={handleSaveStudentCourseData}
                    className="p-6 rounded-2xl bg-[#eaf4fc] border-2 border-[#1E3A8A] space-y-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between border-b border-blue-200 pb-3">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0066ff]">
                          Expediente Académico del Alumno en {catalogMatch.title}
                        </span>
                        <h3 className="text-lg font-extrabold text-[#1E3A8A]">
                          ✏️ Editando a: {selectedStudent.firstName}{' '}
                          {selectedStudent.lastName} ({selectedStudent.email})
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedStudent(null)}
                        className="px-3 py-1 rounded-full bg-white text-slate-600 hover:text-slate-900 text-xs font-bold border border-slate-300 cursor-pointer"
                      >
                        ✕ Cerrar Editor
                      </button>
                    </div>

                    {/* Datos Personales e Institucionales del Alumno */}
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A] mb-3">
                        1. Datos Personales y Cuenta Institucional
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Matrícula
                          </label>
                          <input
                            type="text"
                            required
                            value={editMatricula}
                            onChange={(e) =>
                              setEditMatricula(
                                e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                              )
                            }
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono font-bold text-slate-900"
                          />
                          <p className="text-[10px] font-mono text-[#1E3A8A] mt-1">
                            Correo: {editMatricula.toLowerCase()}@iinicia.org
                          </p>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Nombre(s)
                          </label>
                          <input
                            type="text"
                            required
                            value={editFirstName}
                            onChange={(e) => setEditFirstName(e.target.value)}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Apellidos
                          </label>
                          <input
                            type="text"
                            required
                            value={editLastName}
                            onChange={(e) => setEditLastName(e.target.value)}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Nueva Contraseña (Opcional)
                          </label>
                          <input
                            type="password"
                            placeholder="•••••••• (Sin cambios)"
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono text-slate-900"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Evaluación, Avance y Calificación en este Curso */}
                    <div className="pt-3 border-t border-blue-200">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A] mb-3">
                        2. Evaluación Académica en {catalogMatch.title}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Porcentaje de Avance (0% - 100%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={editProgress}
                            onChange={(e) =>
                              setEditProgress(Number(e.target.value))
                            }
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-bold text-[#1E3A8A]"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Calificación Final (0 - 100)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            placeholder="Sin calificar"
                            value={editGrade}
                            onChange={(e) => setEditGrade(e.target.value)}
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-mono font-bold text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Estado de Acreditación
                          </label>
                          <select
                            value={editStatus}
                            onChange={(e) =>
                              setEditStatus(
                                e.target.value as
                                  | 'EN_CURSO'
                                  | 'APROBADO'
                                  | 'REPROBADO',
                              )
                            }
                            className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 font-bold text-slate-900"
                          >
                            <option value="EN_CURSO">EN CURSO</option>
                            <option value="APROBADO">APROBADO</option>
                            <option value="REPROBADO">REPROBADO</option>
                          </select>
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Retroalimentación / Observaciones del Maestro para el Alumno
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Escribe observaciones sobre el desempeño del alumno en la materia..."
                          value={editFeedback}
                          onChange={(e) => setEditFeedback(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg p-3 text-xs sm:text-sm text-slate-800 outline-none focus:border-[#1E3A8A]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setSelectedStudent(null)}
                        className="px-5 py-2.5 rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-7 py-2.5 rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer"
                      >
                        💾 Guardar Datos y Calificación del Alumno
                      </button>
                    </div>
                  </form>
                )}

                {/* Tabla de Alumnos Inscritos en el Curso */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                        <th className="py-3 px-3 font-bold">Matrícula</th>
                        <th className="py-3 px-3 font-bold">Correo (@iinicia.org)</th>
                        <th className="py-3 px-3 font-bold">Nombre del Alumno</th>
                        <th className="py-3 px-3 font-bold">Avance</th>
                        <th className="py-3 px-3 font-bold">Calificación</th>
                        <th className="py-3 px-3 font-bold">Estado</th>
                        <th className="py-3 px-3 font-bold text-right">
                          Acciones del Maestro
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-700">
                      {enrolledStudentsInCourse.map((stu) => {
                        const rec = stu.courseGrades?.[catalogMatch.slug];
                        const progress = rec?.progress ?? 0;
                        const grade =
                          rec?.grade !== null && rec?.grade !== undefined
                            ? `${rec.grade} / 100`
                            : 'Sin calificar';
                        const status = rec?.status || 'EN_CURSO';

                        return (
                          <tr key={stu.id} className="hover:bg-slate-50">
                            <td className="py-3.5 px-3 font-mono font-bold text-[#0e1b2c]">
                              {stu.matricula || stu.email.split('@')[0]}
                            </td>
                            <td className="py-3.5 px-3 font-mono text-[#1E3A8A] font-semibold">
                              {stu.email}
                            </td>
                            <td className="py-3.5 px-3">
                              <p className="font-bold text-slate-900">
                                {stu.firstName} {stu.lastName}
                              </p>
                              {rec?.feedback && (
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  💬 &ldquo;{rec.feedback}&rdquo;
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#1E3A8A]"
                                    style={{ width: `${progress}%` }}
                                  />
                                </div>
                                <span className="font-bold text-xs">
                                  {progress}%
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 font-mono font-bold text-[#1E3A8A]">
                              {grade}
                            </td>
                            <td className="py-3.5 px-3">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  status === 'APROBADO'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : status === 'REPROBADO'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-blue-100 text-[#1E3A8A]'
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSelectStudentToEdit(stu)}
                                  className="px-3 py-1.5 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 text-white text-xs font-bold transition cursor-pointer"
                                >
                                  ✏️ Ver / Editar Datos y Calificar
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleStudentEnrollmentInCourse(
                                      stu,
                                      false,
                                    )
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 text-xs font-bold transition cursor-pointer"
                                  title="Dar de baja de este curso"
                                >
                                  Quitar
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Alumnos del padrón no inscritos aún en esta materia */}
                {studentsList.some(
                  (s) => !(s.enrolledCourses || []).includes(catalogMatch.slug),
                ) && (
                  <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold text-slate-600">
                      ➕ Inscribir a otro alumno del padrón en {catalogMatch.title}:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {studentsList
                        .filter(
                          (s) =>
                            !(s.enrolledCourses || []).includes(
                              catalogMatch.slug,
                            ),
                        )
                        .map((unEnrolled) => (
                          <button
                            key={unEnrolled.id}
                            type="button"
                            onClick={() =>
                              handleToggleStudentEnrollmentInCourse(
                                unEnrolled,
                                true,
                              )
                            }
                            className="px-3 py-1.5 rounded-full bg-blue-50 hover:bg-[#1E3A8A] text-[#1E3A8A] hover:text-white border border-blue-200 text-xs font-bold transition cursor-pointer"
                          >
                            + Inscribir a {unEnrolled.firstName}{' '}
                            {unEnrolled.lastName} ({unEnrolled.matricula})
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ─────────────────────────────────────────────────────────────
              TEMARIO DE LA MATERIA Y VISTA DE CALIFICACIONES (PARA EL ALUMNO)
          ───────────────────────────────────────────────────────────── */}
          {loading ? (
            <div className="bg-white rounded-xl p-10 text-center border border-slate-200 shadow-2xs">
              <p className="text-sm font-bold text-[#1E3A8A] animate-pulse">
                Consultando contenidos del curso en el servidor...
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* TEMARIO Y RECURSOS PDF (Visible como referencia para Maestro y Alumno) */}
              <div
                className={
                  isTeacher ? 'lg:col-span-12 space-y-6' : 'lg:col-span-7 space-y-6'
                }
              >
                <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-5 bg-[#1E3A8A] text-white flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold">
                        📚 Plan de Estudios y Recursos de la Materia
                      </h2>
                      <p className="text-xs text-blue-200">
                        Sincronizado vía{' '}
                        <code>GET /api/courses/{courseId}/contents</code>
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {contents.map((section: any) => (
                      <div key={section.id} className="p-6 space-y-4">
                        <div>
                          <h3 className="text-base font-extrabold text-[#1E3A8A]">
                            {section.name}
                          </h3>
                          {section.summary && (
                            <p className="text-xs text-slate-600 mt-1">
                              {stripHtmlSafe(section.summary)}
                            </p>
                          )}
                        </div>

                        <div className="space-y-3">
                          {(section.modules || []).map((mod: any) => (
                            <div
                              key={mod.id}
                              className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-[#1E3A8A] px-2 py-0.5 rounded mb-1">
                                    {mod.modname || 'Módulo'}
                                  </span>
                                  <h4 className="text-sm font-bold text-slate-900">
                                    {mod.name}
                                  </h4>
                                </div>
                              </div>

                              {mod.description && (
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {stripHtmlSafe(mod.description)}
                                </p>
                              )}

                              {Array.isArray(mod.pdfFiles) &&
                                mod.pdfFiles.length > 0 && (
                                  <div className="pt-2 flex flex-wrap gap-2">
                                    {mod.pdfFiles.map(
                                      (pdf: any, pIdx: number) => (
                                        <a
                                          key={pIdx}
                                          href={pdf.fileurl}
                                          target={
                                            pdf.fileurl?.startsWith('http')
                                              ? '_blank'
                                              : undefined
                                          }
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold transition"
                                        >
                                          <span>📄</span>
                                          <span>{pdf.filename}</span>
                                        </a>
                                      ),
                                    )}
                                  </div>
                                )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* CALIFICACIONES PERSONALES (SOLO PARA EL ALUMNO, NO PARA EL MAESTRO) */}
              {!isTeacher && (
                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                    <div className="p-5 bg-[#0e1b2c] text-white">
                      <h2 className="text-lg font-bold">
                        📊 Mis Calificaciones y Avance Real
                      </h2>
                      <p className="text-xs text-slate-300">
                        Sincronizado vía{' '}
                        <code>
                          GET /api/courses/{courseId}/grades?moodleUserId=
                          {user?.moodleUserId || 2}
                        </code>
                      </p>
                    </div>

                    <div className="p-6 space-y-6">
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                          <span>Porcentaje de Avance del Alumno</span>
                          <span className="text-[#1E3A8A] text-base">
                            {gradesData?.progressPercentage ?? 0}%
                          </span>
                        </div>
                        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                          <div
                            className="h-full bg-[#1E3A8A] transition-all duration-300"
                            style={{
                              width: `${gradesData?.progressPercentage ?? 0}%`,
                            }}
                          />
                        </div>
                      </div>

                      {gradesData?.courseTotal && (
                        <div className="p-4 rounded-xl bg-[#eaf4fc] border border-blue-200 flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
                              Promedio / Total del Curso
                            </p>
                            <p className="text-[11px] text-slate-600">
                              Escala: 0 a{' '}
                              {gradesData.courseTotal.grademax || 100}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl font-black text-[#1E3A8A]">
                              {gradesData.courseTotal.gradeformatted}
                            </span>
                            {gradesData.courseTotal.percentageformatted && (
                              <p className="text-xs font-bold text-[#0066ff]">
                                {gradesData.courseTotal.percentageformatted}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                              <th className="py-2 px-2 font-bold">
                                Actividad / Evaluable
                              </th>
                              <th className="py-2 px-2 font-bold">
                                Calificación
                              </th>
                              <th className="py-2 px-2 font-bold">Estado</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {(gradesData?.gradeItems || []).map((item: any) => (
                              <tr key={item.id} className="hover:bg-slate-50">
                                <td className="py-3 px-2">
                                  <p className="font-bold text-slate-900">
                                    {item.itemname}
                                  </p>
                                  {item.feedback && (
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                      {item.feedback}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3 px-2 font-mono font-bold text-[#1E3A8A]">
                                  {item.gradeformatted} / {item.grademax}
                                </td>
                                <td className="py-3 px-2">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      item.status === 'CALIFICADO'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        <SiteFooter />
      </div>
    </ProtectedRoute>
  );
}
