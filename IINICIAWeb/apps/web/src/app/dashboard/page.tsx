'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import axios from 'axios';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import ProtectedRoute from '@/components/ProtectedRoute';
import MoodleLivePanel from '@/components/MoodleLivePanel';
import {
  createStudentWithMatricula,
  deleteInstitutionalAccount,
  generateNextMatricula,
  getInstitutionalAccounts,
  InstitutionalAccount,
  updateStudentAccountByTeacher,
} from '@/data/accountsStore';
import { CourseData, getAllCourses } from '@/data/coursesData';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [catalogCourses, setCatalogCourses] = useState<CourseData[]>([]);

  // Staff (DOCENTE / PROFESOR / ADMIN) Student Enrollment state
  const [accountsList, setAccountsList] = useState<InstitutionalAccount[]>([]);
  const [matriculaInput, setMatriculaInput] = useState('');
  const [firstNameInput, setFirstNameInput] = useState('');
  const [lastNameInput, setLastNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('+52 55 ');
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedCourses, setSelectedCourses] = useState<string[]>([
    'base-de-datos',
    'inter-comunicaciones',
  ]);
  const [enrollStatus, setEnrollStatus] = useState<{
    ok: boolean;
    message: string;
    createdAccount?: InstitutionalAccount;
  } | null>(null);

  // Teacher Inline Edit Student Modal/Drawer state
  const [editingStudent, setEditingStudent] =
    useState<InstitutionalAccount | null>(null);
  const [editMatricula, setEditMatricula] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editCourses, setEditCourses] = useState<string[]>([]);
  const [editFeedbackMsg, setEditFeedbackMsg] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) return;

    try {
      const parsedUser = JSON.parse(stored);
      setUser(parsedUser);

      const allAccs = getInstitutionalAccounts();
      setAccountsList(allAccs);
      setCatalogCourses(getAllCourses());
      setMatriculaInput(generateNextMatricula());

      if (parsedUser.moodleUserId) {
        axios
          .get(
            `http://localhost:4000/api/courses?moodleUserId=${parsedUser.moodleUserId}`,
          )
          .then((res) => {
            if (Array.isArray(res.data)) setCourses(res.data);
          })
          .catch(() => { });
      }
    } catch {
      // Handled by ProtectedRoute
    }
  }, []);

  const handleLogout = async () => {
    try {
      await axios.post(
        'http://localhost:4000/api/auth/logout',
        {},
        { withCredentials: true },
      );
    } catch {
      // ignore
    }
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    router.push('/login');
  };

  const userRole = String(user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'ADMIN_ACADEMICO', 'SUPERADMIN'].includes(userRole);
  const isTeacher = ['DOCENTE', 'PROFESOR'].includes(userRole);
  const isStaff = isAdmin || isTeacher;

  const computedInstitutionalEmail = matriculaInput.trim()
    ? `${matriculaInput
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .toLowerCase()}@iinicia.org`
    : 'matricula@iinicia.org';

  const handleToggleCourseAssign = (slug: string) => {
    if (selectedCourses.includes(slug)) {
      setSelectedCourses(selectedCourses.filter((c) => c !== slug));
    } else {
      setSelectedCourses([...selectedCourses, slug]);
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrollStatus(null);

    try {
      const creatorLabel = `${user.firstName} ${user.lastName} (${userRole})`;
      const newStudent = createStudentWithMatricula({
        matricula: matriculaInput,
        firstName: firstNameInput,
        lastName: lastNameInput,
        phone: phoneInput,
        password: passwordInput,
        enrolledCourses: selectedCourses,
        createdBy: creatorLabel,
      });

      try {
        const token = localStorage.getItem('accessToken') || '';
        await axios.post(
          'http://localhost:4000/api/students/enroll',
          {
            matricula: newStudent.matricula,
            firstName: newStudent.firstName,
            lastName: newStudent.lastName,
            phone: newStudent.phone,
            password: passwordInput,
            courses: selectedCourses,
            createdByRole: user.role,
          },
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
      } catch {
        // Local store already persisted
      }

      const refreshed = getInstitutionalAccounts();
      setAccountsList(refreshed);
      setEnrollStatus({
        ok: true,
        message: `¡Alumno dado de alta exitosamente! Correo asignado: ${newStudent.email} con 2FA obligatorio activo.`,
        createdAccount: newStudent,
      });

      setFirstNameInput('');
      setLastNameInput('');
      setPasswordInput('');
      setMatriculaInput(generateNextMatricula());
    } catch (err: any) {
      setEnrollStatus({
        ok: false,
        message: err.message || 'Error al dar de alta al alumno.',
      });
    }
  };

  const openEditStudentModal = (stu: InstitutionalAccount) => {
    setEditingStudent(stu);
    setEditMatricula(stu.matricula || stu.email.split('@')[0]);
    setEditFirstName(stu.firstName);
    setEditLastName(stu.lastName);
    setEditPassword('');
    setEditCourses(stu.enrolledCourses || []);
    setEditFeedbackMsg('');
  };

  const handleSaveEditedStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    updateStudentAccountByTeacher(editingStudent.id, {
      firstName: editFirstName,
      lastName: editLastName,
      matricula: editMatricula,
      password: editPassword.trim() ? editPassword.trim() : undefined,
      enrolledCourses: editCourses,
    });

    setAccountsList(getInstitutionalAccounts());
    setEditFeedbackMsg('¡Datos del alumno actualizados correctamente!');
    setTimeout(() => {
      setEditingStudent(null);
      setEditFeedbackMsg('');
    }, 900);
  };

  const studentAccounts = accountsList.filter((a) => a.role === 'ESTUDIANTE');

  const handleDeleteStudent = async (stu: InstitutionalAccount) => {
    try {
      const token = localStorage.getItem('accessToken') || '';
      await axios.delete(`http://localhost:4000/api/users/${stu.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // ignore if local
    }
    deleteInstitutionalAccount(stu.id);
    deleteInstitutionalAccount(stu.email);
    setAccountsList(getInstitutionalAccounts());
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#f1f5f9] text-slate-900 flex flex-col selection:bg-[#1E3A8A] selection:text-white">
        {/* Top Institutional Bar (Navy Blue #1E3A8A) */}
        <div className="bg-[#1E3A8A] text-white border-b border-blue-800 px-4 sm:px-8 py-2.5 text-xs">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold">
                Sesión Activa: {user?.firstName} {user?.lastName} ({user?.email})
              </span>
              <span className="px-2 py-0.5 rounded bg-white/15 font-bold uppercase text-[10px]">
                {userRole || 'ESTUDIANTE'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/perfil"
                className="px-3.5 py-1 rounded-full bg-white/10 hover:bg-white/20 font-bold transition"
              >
                👤 Mi Perfil
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="px-3.5 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold transition"
                >
                  🛡️ Panel Admin (RBAC)
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="px-3.5 py-1 rounded-full bg-red-600/80 hover:bg-red-600 text-white font-bold transition cursor-pointer"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>

        {/* Hero Banner */}
        <div className="relative bg-[#121526] text-white rounded-br-[80px] sm:rounded-br-[110px] overflow-hidden">
          <div className="absolute inset-0 z-0">
            <Image
              src="/courses-hero-bg.png"
              alt="Panel Institucional - IINICIA"
              fill
              priority
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-[#1E3A8A]/45" />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-14">
            <SiteHeader />

            <div className="mt-10 md:pl-[165px] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-3 py-0.5 rounded-full bg-[#1E3A8A] border border-blue-400/40 text-white text-[11px] font-bold uppercase tracking-wider">
                    {isTeacher
                      ? '👨‍🏫 Portal del Maestro / Docente'
                      : isAdmin
                        ? '🛡️ Portal de Administración'
                        : `🎓 Alumno · Matrícula: ${user?.matricula || user?.email?.split('@')[0]
                        }`}
                  </span>
                  <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold">
                    🔒 Verificado con 2FA
                  </span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight">
                  Bienvenido, {user?.firstName} {user?.lastName}
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-sky-200 font-mono">
                  Correo institucional: <strong>{user?.email}</strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/perfil"
                  className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  👤 Editar Mi Perfil
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="px-5 py-2.5 rounded-full bg-[#0066ff] hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider transition shadow-md"
                  >
                    🛡️ Gestionar Roles y Cursos (/admin)
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 bg-white py-12 px-4 sm:px-8">
          <div className="max-w-[1040px] mx-auto space-y-12">
            {/* PANEL EN VIVO DE CONEXIÓN CON MOODLE REST API (http://localhost:8080) */}
            <MoodleLivePanel />
            {/* ─────────────────────────────────────────────────────────────
                PANEL DE CONTROL ESCOLAR (MAESTRO Y ADMIN):
                ALTA Y EDICIÓN DE DATOS DE ALUMNOS CON MATRÍCULA ({matricula}@iinicia.org)
            ───────────────────────────────────────────────────────────── */}
            {isStaff && (
              <section className="rounded-2xl border-2 border-[#1E3A8A] bg-[#f8fbff] overflow-hidden shadow-sm">
                <div className="p-6 sm:p-8 bg-[#1E3A8A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold uppercase tracking-wider mb-2">
                      Gestión Escolar Docente · Permisos de {userRole}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold">
                      Alta y Edición de Alumnos por Matrícula
                    </h2>
                    <p className="text-xs sm:text-sm text-blue-100 mt-1">
                      Da de alta nuevos alumnos con correo{' '}
                      <code className="text-sky-300">matricula@iinicia.org</code> o haz clic en{' '}
                      <strong>✏️ Editar Datos</strong> sobre cualquier alumno para modificar su
                      información y materias asignadas.
                    </p>
                  </div>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="shrink-0 px-5 py-2.5 rounded-full bg-white text-[#1E3A8A] font-extrabold text-xs uppercase tracking-wider hover:bg-blue-50 transition"
                    >
                      Ir al Panel RBAC (/admin) &rarr;
                    </Link>
                  )}
                </div>

                <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <form
                    onSubmit={handleEnrollStudent}
                    className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-4"
                  >
                    <h3 className="text-base font-extrabold text-[#1E3A8A] border-b border-slate-100 pb-2">
                      ➕ Dar de Alta Nuevo Alumno
                    </h3>

                    {enrollStatus && (
                      <div
                        className={`p-3.5 rounded-lg text-xs font-medium border ${enrollStatus.ok
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-red-50 border-red-300 text-red-800'
                          }`}
                      >
                        <p className="font-bold">{enrollStatus.message}</p>
                        {enrollStatus.createdAccount && (
                          <div className="mt-2 pt-2 border-t border-emerald-200 font-mono text-[11px] space-y-0.5">
                            <p>Matrícula: {enrollStatus.createdAccount.matricula}</p>
                            <p>Correo: {enrollStatus.createdAccount.email}</p>
                            <p>Contraseña y 2FA: Configurados de forma confidencial 🔒</p>
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-700">
                          Número de Matrícula *
                        </label>
                        <button
                          type="button"
                          onClick={() => setMatriculaInput(generateNextMatricula())}
                          className="text-[11px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                        >
                          Autogenerar siguiente
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Ej: 20260002"
                        value={matriculaInput}
                        onChange={(e) =>
                          setMatriculaInput(
                            e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                          )
                        }
                        className="w-full h-[42px] bg-white border border-slate-300 rounded px-3 text-sm font-mono font-bold text-[#0e1b2c] outline-none focus:border-[#1E3A8A]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Correo Institucional Asignado (Automático)
                      </label>
                      <div className="w-full h-[42px] bg-[#eaf4fc] border border-[#1E3A8A]/40 rounded px-3 flex items-center justify-between text-xs sm:text-sm font-mono font-bold text-[#1E3A8A]">
                        <span>{computedInstitutionalEmail}</span>
                        <span className="text-[10px] bg-[#1E3A8A] text-white px-2 py-0.5 rounded font-sans">
                          Oficial
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nombre(s) *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej: Juan Carlos"
                          value={firstNameInput}
                          onChange={(e) => setFirstNameInput(e.target.value)}
                          className="w-full h-[40px] bg-white border border-slate-300 rounded px-3 text-xs sm:text-sm outline-none focus:border-[#1E3A8A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Apellidos *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej: Hernández"
                          value={lastNameInput}
                          onChange={(e) => setLastNameInput(e.target.value)}
                          className="w-full h-[40px] bg-white border border-slate-300 rounded px-3 text-xs sm:text-sm outline-none focus:border-[#1E3A8A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          📱 Teléfono Celular (2FA SMS)
                        </label>
                        <input
                          type="tel"
                          placeholder="Ej: +52 55 1234 5678"
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          className="w-full h-[40px] bg-white border border-slate-300 rounded px-3 text-xs sm:text-sm font-mono outline-none focus:border-[#1E3A8A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Contraseña Inicial *
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          className="w-full h-[40px] bg-white border border-slate-300 rounded px-3 text-xs sm:text-sm font-mono outline-none focus:border-[#1E3A8A]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Cursos Inscritos para este Alumno
                      </label>
                      <div className="space-y-1.5 text-xs">
                        {catalogCourses.map((c) => (
                          <label
                            key={c.slug}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedCourses.includes(c.slug)}
                              onChange={() => handleToggleCourseAssign(c.slug)}
                              className="accent-[#1E3A8A]"
                            />
                            <span>{c.title}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer shadow-sm"
                    >
                      Dar de Alta Alumno con Matrícula
                    </button>
                  </form>

                  {/* Tabla de Alumnos con Edición Directa para el Maestro */}
                  <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                        <div>
                          <h3 className="text-base font-extrabold text-[#1E3A8A]">
                            📋 Padrón de Alumnos ({studentAccounts.length})
                          </h3>
                          <p className="text-xs text-slate-500">
                            Haz clic en <strong>✏️ Editar Datos</strong> para modificar el
                            nombre, matrícula, contraseña o cursos de cualquier alumno.
                          </p>
                        </div>
                      </div>

                      {/* Editor Inline cuando el Maestro selecciona un alumno */}
                      {editingStudent && (
                        <form
                          onSubmit={handleSaveEditedStudent}
                          className="mb-6 p-5 rounded-xl bg-[#eaf4fc] border-2 border-[#1E3A8A] space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-extrabold text-[#1E3A8A]">
                              ✏️ Editando Datos del Alumno: {editingStudent.firstName}{' '}
                              {editingStudent.lastName}
                            </h4>
                            <button
                              type="button"
                              onClick={() => setEditingStudent(null)}
                              className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                              ✕ Cerrar
                            </button>
                          </div>

                          {editFeedbackMsg && (
                            <div className="p-2.5 rounded bg-emerald-100 text-emerald-900 text-xs font-bold">
                              {editFeedbackMsg}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <label className="block font-bold text-slate-700 mb-1">
                                Matrícula (@iinicia.org)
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
                                className="w-full h-9 bg-white border border-slate-300 rounded px-2.5 font-mono font-bold"
                              />
                              <p className="text-[10px] text-[#1E3A8A] font-mono mt-0.5">
                                Correo: {editMatricula.toLowerCase()}@iinicia.org
                              </p>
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
                                className="w-full h-9 bg-white border border-slate-300 rounded px-2.5 font-mono"
                              />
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
                                className="w-full h-9 bg-white border border-slate-300 rounded px-2.5"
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
                                className="w-full h-9 bg-white border border-slate-300 rounded px-2.5"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Cursos Asignados al Alumno:
                            </label>
                            <div className="flex flex-wrap gap-3 text-xs">
                              {catalogCourses.map((c) => (
                                <label
                                  key={c.slug}
                                  className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1 rounded border border-slate-300 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={editCourses.includes(c.slug)}
                                    onChange={() => {
                                      if (editCourses.includes(c.slug)) {
                                        setEditCourses(
                                          editCourses.filter((s) => s !== c.slug),
                                        );
                                      } else {
                                        setEditCourses([...editCourses, c.slug]);
                                      }
                                    }}
                                    className="accent-[#1E3A8A]"
                                  />
                                  <span>{c.title}</span>
                                </label>
                              ))}
                            </div>
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingStudent(null)}
                              className="px-4 py-1.5 rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              className="px-5 py-1.5 rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
                            >
                              Guardar Cambios del Alumno
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                              <th className="py-2.5 px-2 font-bold">Matrícula / Correo</th>
                              <th className="py-2.5 px-2 font-bold">Alumno</th>
                              <th className="py-2.5 px-2 font-bold">Cursos Inscritos</th>
                              <th className="py-2.5 px-2 font-bold text-right">
                                Gestión Docente
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {studentAccounts.map((stu) => (
                              <tr key={stu.id} className="hover:bg-slate-50/80">
                                <td className="py-3 px-2">
                                  <p className="font-mono font-bold text-[#0e1b2c]">
                                    {stu.matricula}
                                  </p>
                                  <p className="font-mono text-[11px] text-[#1E3A8A]">
                                    {stu.email}
                                  </p>
                                </td>
                                <td className="py-3 px-2">
                                  <p className="font-bold text-slate-900">
                                    {stu.firstName} {stu.lastName}
                                  </p>
                                  <p className="text-[10px] text-emerald-700 font-semibold">
                                    🔒 Credenciales confidenciales
                                  </p>
                                </td>
                                <td className="py-3 px-2">
                                  <div className="flex flex-col gap-1">
                                    {(stu.enrolledCourses || []).map((slug) => {
                                      const rec = stu.courseGrades?.[slug];
                                      const pct = rec?.progress ?? 0;
                                      const status = rec?.status || 'EN_CURSO';
                                      const grade = rec?.grade;
                                      return (
                                        <div
                                          key={slug}
                                          className="flex items-center gap-1.5 flex-wrap"
                                        >
                                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1E3A8A] text-[10px] font-bold">
                                            {slug}
                                          </span>
                                          <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${status === 'APROBADO'
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : status === 'REPROBADO'
                                                  ? 'bg-red-100 text-red-800'
                                                  : 'bg-amber-100 text-amber-800'
                                              }`}
                                          >
                                            {status === 'APROBADO'
                                              ? `✓ APROBADO (${grade ?? 100}%)`
                                              : `${pct}% · ${status}`}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </td>
                                <td className="py-3 px-2 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditStudentModal(stu)}
                                      className="px-2.5 py-1 rounded bg-blue-50 hover:bg-[#1E3A8A] text-[#1E3A8A] hover:text-white border border-blue-200 text-[11px] font-bold transition cursor-pointer"
                                    >
                                      ✏️ Editar Datos
                                    </button>
                                    {isAdmin && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteStudent(stu)}
                                        className="px-2.5 py-1 rounded bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 text-[11px] font-bold transition cursor-pointer"
                                      >
                                        🗑️
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ─────────────────────────────────────────────────────────────
                SECCIÓN DE CURSOS:
                - Para MAESTRO (DOCENTE/PROFESOR): "Mis Cursos Impartidos — Control de Alumnos" (Sin botón de tomar curso como alumno)
                - Para ESTUDIANTE: "Mis Cursos Autorizados"
            ───────────────────────────────────────────────────────────── */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-8">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#1E3A8A]">
                    {isTeacher
                      ? '👨‍🏫 Cursos Impartidos — Gestión y Calificación de Alumnos'
                      : 'Mis Cursos Autorizados'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {isTeacher
                      ? 'Selecciona una materia para ver la lista de alumnos inscritos, editar sus datos personales, revisar su avance y asignar sus calificaciones.'
                      : 'Selecciona una materia para consultar su Detalle Académico, Temario y Calificaciones o entrar al Aula Interactiva.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {isAdmin && (
                    <Link
                      href="/admin#crear-cursos"
                      className="inline-flex items-center justify-center rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs tracking-wider uppercase px-6 py-2.5 transition shadow-xs"
                    >
                      ➕ Crear Nuevo Curso
                    </Link>
                  )}
                  {!isTeacher && (
                    <Link
                      href="/cursos"
                      className="inline-flex items-center justify-center rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-xs tracking-wider uppercase px-6 py-2.5 transition"
                    >
                      Ir a Pestaña Cursos &rarr;
                    </Link>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {catalogCourses.map((course) => {
                  const enrolledInCourseCount = studentAccounts.filter((s) =>
                    (s.enrolledCourses || []).includes(course.slug),
                  ).length;

                  return (
                    <div
                      key={course.id}
                      className="relative bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col justify-between hover:border-[#1E3A8A] transition"
                    >
                      <div>
                        <div className="relative w-full aspect-[316/185] overflow-hidden bg-[#062856]">
                          <Image
                            src={course.image}
                            alt={course.title}
                            fill
                            className="object-cover"
                          />
                          <span className="absolute top-3 left-3 bg-[#4caf50] text-white text-xs font-bold px-3 py-1 rounded-xs shadow-xs">
                            {isTeacher
                              ? `👨‍🏫 ${enrolledInCourseCount} Alumnos Inscritos`
                              : `${course.badge} · ${course.duration}`}
                          </span>
                        </div>

                        <div className="p-6">
                          <h3 className="text-2xl font-extrabold text-[#0e1b2c] mb-2">
                            {course.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                            {course.description}
                          </p>
                        </div>
                      </div>

                      {isTeacher ? (
                        /* VISTA EXCLUSIVA DEL MAESTRO: No se une como alumno, sino que gestiona y califica a sus alumnos */
                        <div className="px-6 pb-6 pt-3 border-t border-slate-100">
                          <Link
                            href={`/dashboard/curso/${course.id}`}
                            className="block w-full text-center bg-[#1E3A8A] hover:bg-blue-900 text-white text-xs font-bold uppercase tracking-wider py-3.5 px-4 rounded-lg transition shadow-xs"
                          >
                            👨‍🏫 Ver y Editar Datos / Calificaciones de Alumnos ({enrolledInCourseCount})
                          </Link>
                        </div>
                      ) : (
                        /* VISTA PARA ALUMNO (o ADMIN) */
                        <div className="px-6 pb-6 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Link
                            href={`/dashboard/curso/${course.id}`}
                            className="text-center bg-[#1E3A8A] hover:bg-blue-900 text-white text-xs font-bold uppercase tracking-wider py-3 px-4 rounded-lg transition"
                          >
                            📊 {isAdmin ? 'Gestionar Alumnos / Temario' : 'Temario y Calificaciones'}
                          </Link>
                          <Link
                            href={`/cursos/${course.slug}`}
                            className="text-center bg-[#428bca] hover:bg-[#357ebd] text-white text-xs font-bold uppercase tracking-wider py-3 px-4 rounded-lg transition"
                          >
                            ⚡ Entrar al Curso
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}

                {courses
                  .filter((c) => c.id > 2)
                  .map((course) => (
                    <div
                      key={course.id}
                      className="relative bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col justify-between hover:border-[#1E3A8A] transition"
                    >
                      <div className="p-6">
                        <span className="inline-block bg-blue-50 text-[#1E3A8A] text-xs font-bold px-3 py-1 rounded-full mb-3">
                          Moodle ID #{course.id}
                        </span>
                        <h3 className="text-2xl font-extrabold text-[#0e1b2c] mb-2">
                          {course.fullname}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Materia sincronizada directamente desde el servidor Moodle LMS.
                        </p>
                      </div>
                      <div className="px-6 pb-6">
                        <Link
                          href={`/dashboard/curso/${course.id}`}
                          className="block w-full text-center bg-[#1E3A8A] hover:bg-blue-900 text-white text-xs font-bold uppercase tracking-wider py-3 px-4 rounded-lg transition"
                        >
                          {isTeacher
                            ? '👨‍🏫 Ver y Editar Alumnos del Curso'
                            : '📊 Ver Temario y Calificaciones Moodle'}
                        </Link>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </main>

        <SiteFooter />
      </div>
    </ProtectedRoute>
  );
}
