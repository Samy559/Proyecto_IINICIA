'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import axios from 'axios';
import ProtectedRoute from '@/components/ProtectedRoute';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import MoodleLivePanel from '@/components/MoodleLivePanel';
import {
  deleteInstitutionalAccount,
  getInstitutionalAccounts,
  saveInstitutionalAccounts,
} from '@/data/accountsStore';
import {
  CourseData,
  createCustomCourse,
  deleteCourseFromCatalog,
  getAllCourses,
} from '@/data/coursesData';

interface AdminUserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  moodleUserId: number | null;
}

export default function AdminPanelPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Courses Management State
  const [coursesList, setCoursesList] = useState<CourseData[]>([]);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseFullTitle, setCourseFullTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [courseDuration, setCourseDuration] = useState('20 Horas');
  const [courseLevel, setCourseLevel] = useState('Principiante a Intermedio');
  const [courseInstructor, setCourseInstructor] = useState(
    'Dr. Alejandro Mendoza · Facultad de Ingeniería IINICIA',
  );
  const [courseImage, setCourseImage] = useState('/course-base-de-datos.png');
  const [courseBadge, setCourseBadge] = useState('Free');
  const [courseDescription, setCourseDescription] = useState('');
  const [courseTopics, setCourseTopics] = useState(
    'Fundamentos y Conceptos Clave\nLaboratorio Práctico y Simulación\nCasos de Uso e Implementación Real',
  );

  const normalizeRoleForSelect = (
    rawRole: string,
  ): 'ESTUDIANTE' | 'DOCENTE' | 'ADMIN' => {
    const r = String(rawRole || '').toUpperCase();
    if (['ADMIN', 'ADMIN_ACADEMICO', 'SUPERADMIN'].includes(r)) return 'ADMIN';
    if (['DOCENTE', 'PROFESOR'].includes(r)) return 'DOCENTE';
    return 'ESTUDIANTE';
  };

  useEffect(() => {
    setCoursesList(getAllCourses());

    async function loadUsers() {
      setLoading(true);
      const token = localStorage.getItem('accessToken') || '';
      const localAccounts = getInstitutionalAccounts().map((a, idx) => ({
        id: a.id,
        email: a.email,
        firstName: a.firstName,
        lastName: a.lastName,
        role: normalizeRoleForSelect(a.role),
        moodleUserId: idx + 1,
      }));

      try {
        const res = await axios.get('http://localhost:4000/api/users', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (Array.isArray(res.data) && res.data.length > 0) {
          // Merge API users and local institutional accounts without duplicates
          const mergedMap = new Map<string, AdminUserRow>();
          for (const u of res.data) {
            mergedMap.set(u.email.toLowerCase(), u);
          }
          for (const loc of localAccounts) {
            if (!mergedMap.has(loc.email.toLowerCase())) {
              mergedMap.set(loc.email.toLowerCase(), loc);
            }
          }
          setUsers(Array.from(mergedMap.values()));
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to local institutional accounts
      }

      setUsers(localAccounts);
      setLoading(false);
    }

    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        String(u.role).toLowerCase().includes(q),
    );
  }, [users, searchQuery]);

  const handleRoleChange = async (
    targetUser: AdminUserRow,
    newRole: 'ESTUDIANTE' | 'DOCENTE' | 'ADMIN',
  ) => {
    setUpdatingId(targetUser.id);
    setStatusBanner(null);

    try {
      const token = localStorage.getItem('accessToken') || '';
      try {
        await axios.patch(
          `http://localhost:4000/api/users/${targetUser.id}/role`,
          { role: newRole },
          { headers: { Authorization: `Bearer ${token}` } },
        );
      } catch {
        // Also persist in local institutional accounts below
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: newRole } : u)),
      );

      const localAccs = getInstitutionalAccounts().map((a) =>
        a.id === targetUser.id ||
        a.email.toLowerCase() === targetUser.email.toLowerCase()
          ? { ...a, role: newRole as any }
          : a,
      );
      saveInstitutionalAccounts(localAccs);

      setStatusBanner({
        ok: true,
        message: `Rol de ${targetUser.firstName} ${targetUser.lastName} (${targetUser.email}) actualizado a ${newRole}.`,
      });
    } catch (err: any) {
      setStatusBanner({
        ok: false,
        message:
          err.response?.data?.message || 'Error al cambiar el rol del usuario.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUser = async (targetUser: AdminUserRow) => {
    if (targetUser.email.toLowerCase() === 'admin@iinicia.org') {
      setStatusBanner({
        ok: false,
        message: 'Por seguridad, no puedes eliminar la cuenta principal de Administrador (admin@iinicia.org).',
      });
      return;
    }

    setUpdatingId(targetUser.id);
    setStatusBanner(null);

    try {
      const token = localStorage.getItem('accessToken') || '';
      try {
        await axios.delete(`http://localhost:4000/api/users/${targetUser.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Also delete from local store below
      }

      deleteInstitutionalAccount(targetUser.id);
      deleteInstitutionalAccount(targetUser.email);

      setUsers((prev) =>
        prev.filter(
          (u) =>
            u.id !== targetUser.id &&
            u.email.toLowerCase() !== targetUser.email.toLowerCase(),
        ),
      );

      setStatusBanner({
        ok: true,
        message: `Usuario ${targetUser.firstName} ${targetUser.lastName} (${targetUser.email}) eliminado permanentemente.`,
      });
    } catch (err: any) {
      setStatusBanner({
        ok: false,
        message:
          err.response?.data?.message || 'Error al eliminar el usuario.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);

    if (!courseTitle.trim()) {
      setStatusBanner({
        ok: false,
        message: 'El título del curso es obligatorio.',
      });
      return;
    }

    const created = createCustomCourse({
      title: courseTitle,
      fullTitle: courseFullTitle || courseTitle,
      code: courseCode || `IIN-${coursesList.length + 1}01`,
      duration: courseDuration,
      level: courseLevel,
      instructor: courseInstructor,
      description: courseDescription,
      image: courseImage,
      badge: courseBadge,
      topicsText: courseTopics,
    });

    try {
      const token = localStorage.getItem('accessToken') || '';
      await axios.post(
        'http://localhost:4000/api/courses',
        {
          title: created.title,
          fullTitle: created.fullTitle,
          shortname: courseCode || `IIN-${created.id}`,
          duration: created.duration,
          level: created.level,
          instructor: created.instructor,
          description: created.description,
          image: created.image,
          badge: created.badge,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
    } catch {
      // Saved in local catalog
    }

    setCoursesList(getAllCourses());
    setCourseTitle('');
    setCourseFullTitle('');
    setCourseCode('');
    setCourseDescription('');

    setStatusBanner({
      ok: true,
      message: `¡Curso "${created.title}" creado exitosamente! Ya está disponible en la pestaña Cursos (/cursos) y cuenta con aula interactiva, simulador, examen final y certificado digital.`,
    });
  };

  const handleDeleteCourse = async (course: CourseData) => {
    try {
      const token = localStorage.getItem('accessToken') || '';
      await axios.delete(`http://localhost:4000/api/courses/${course.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // ignore
    }

    const updated = deleteCourseFromCatalog(course.slug);
    setCoursesList(updated);
    setStatusBanner({
      ok: true,
      message: `Curso "${course.title}" eliminado del catálogo.`,
    });
  };

  return (
    <ProtectedRoute requireAdmin={true}>
      <div className="min-h-screen bg-[#f1f5f9] text-slate-900 flex flex-col">
        {/* Institutional Navy Blue Header (#1E3A8A) */}
        <div className="bg-[#1E3A8A] text-white rounded-br-[70px] overflow-hidden shadow-md">
          <div className="max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-12">
            <SiteHeader />

            <div className="mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-white/15 text-sky-200 text-xs font-bold uppercase tracking-wider mb-2">
                  🛡️ Panel Administrativo General · Solo ADMIN
                </span>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  Administración de Usuarios y Creación de Cursos
                </h1>
                <p className="text-xs sm:text-sm text-blue-100 mt-1">
                  Gestiona roles, elimina cuentas de usuario y crea nuevos cursos interactivos para
                  la plataforma IINICIA.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  &larr; Dashboard
                </Link>
                <a
                  href="http://localhost:4000/api/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 rounded-full bg-[#0066ff] hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider transition shadow-sm"
                >
                  📄 Abrir Swagger (/api/docs)
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 space-y-10">
          {/* PANEL EN VIVO DE CONEXIÓN CON MOODLE REST API (http://localhost:8080) */}
          <MoodleLivePanel />

          {statusBanner && (
            <div
              className={`p-4 rounded-xl border text-xs sm:text-sm font-semibold ${
                statusBanner.ok
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-red-50 border-red-300 text-red-800'
              }`}
            >
              {statusBanner.message}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              SECCIÓN 1: CREACIÓN Y GESTIÓN DE CURSOS (SOLO ADMIN)
          ───────────────────────────────────────────────────────────── */}
          <section
            id="crear-cursos"
            className="bg-white rounded-2xl border-2 border-[#1E3A8A] shadow-sm overflow-hidden"
          >
            <div className="p-6 bg-[#1E3A8A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold uppercase tracking-wider mb-1">
                  Catálogo Académico IINICIA
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold">
                  📚 Crear Nuevo Curso y Gestionar Oferta Académica
                </h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  Todo curso creado aquí se publica automáticamente en la pestaña{' '}
                  <strong>Cursos (/cursos)</strong> con sus lecciones, simulador, examen final y
                  certificado digital.
                </p>
              </div>
              <Link
                href="/cursos"
                className="shrink-0 px-5 py-2 rounded-full bg-white text-[#1E3A8A] font-extrabold text-xs uppercase tracking-wider hover:bg-blue-50 transition"
              >
                Ver Pestaña Cursos &rarr;
              </Link>
            </div>

            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Formulario para Crear Curso */}
              <form
                onSubmit={handleCreateCourse}
                className="lg:col-span-5 bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-4"
              >
                <h3 className="text-base font-extrabold text-[#1E3A8A] border-b border-slate-200 pb-2">
                  ➕ Formulario de Creación de Curso
                </h3>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Título del Curso (Tarjeta) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Inteligencia Artificial"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    className="w-full h-[40px] bg-white border border-slate-300 rounded-lg px-3 text-sm outline-none focus:border-[#1E3A8A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre Académico Completo
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Fundamentos de Inteligencia Artificial y Machine Learning"
                    value={courseFullTitle}
                    onChange={(e) => setCourseFullTitle(e.target.value)}
                    className="w-full h-[40px] bg-white border border-slate-300 rounded-lg px-3 text-xs sm:text-sm outline-none focus:border-[#1E3A8A]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Código (Shortname)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: IA-103"
                      value={courseCode}
                      onChange={(e) => setCourseCode(e.target.value)}
                      className="w-full h-[40px] bg-white border border-slate-300 rounded-lg px-3 text-xs sm:text-sm font-mono outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Duración
                    </label>
                    <input
                      type="text"
                      value={courseDuration}
                      onChange={(e) => setCourseDuration(e.target.value)}
                      className="w-full h-[40px] bg-white border border-slate-300 rounded-lg px-3 text-xs sm:text-sm outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Portada del Curso
                    </label>
                    <select
                      value={courseImage}
                      onChange={(e) => setCourseImage(e.target.value)}
                      className="w-full h-[40px] bg-white border border-slate-300 rounded-lg px-2.5 text-xs outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="/course-base-de-datos.png">
                        Portada Ingeniería / Datos (Azul)
                      </option>
                      <option value="/course-inter-comunicaciones.png">
                        Portada Redes / Telecomunicaciones
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Etiqueta (Badge)
                    </label>
                    <input
                      type="text"
                      value={courseBadge}
                      onChange={(e) => setCourseBadge(e.target.value)}
                      className="w-full h-[40px] bg-white border border-slate-300 rounded-lg px-3 text-xs sm:text-sm outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Docente Titular
                  </label>
                  <input
                    type="text"
                    value={courseInstructor}
                    onChange={(e) => setCourseInstructor(e.target.value)}
                    className="w-full h-[40px] bg-white border border-slate-300 rounded-lg px-3 text-xs sm:text-sm outline-none focus:border-[#1E3A8A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Descripción del Curso
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Describe qué aprenderán los estudiantes en este curso..."
                    value={courseDescription}
                    onChange={(e) => setCourseDescription(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs sm:text-sm outline-none focus:border-[#1E3A8A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Temas / Lecciones del Curso (1 por línea)
                  </label>
                  <textarea
                    rows={3}
                    value={courseTopics}
                    onChange={(e) => setCourseTopics(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs font-mono outline-none focus:border-[#1E3A8A]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer shadow-sm"
                >
                  ➕ Crear y Publicar Curso Ahora
                </button>
              </form>

              {/* Lista de Cursos Activos con opción de Eliminar */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#1E3A8A]">
                      📋 Cursos Publicados en la Plataforma ({coursesList.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Puedes abrir el aula interactiva o eliminar cualquier curso del catálogo.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {coursesList.map((course) => (
                    <div
                      key={course.slug}
                      className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative w-full aspect-[316/160] bg-[#062856]">
                          <Image
                            src={course.image}
                            alt={course.title}
                            fill
                            className="object-cover"
                          />
                          <span className="absolute top-2.5 left-2.5 bg-[#4caf50] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-xs">
                            {course.badge}
                          </span>
                        </div>
                        <div className="p-4">
                          <h4 className="font-extrabold text-base text-[#0e1b2c]">
                            {course.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                            {course.fullTitle}
                          </p>
                          <p className="text-[11px] text-[#1E3A8A] font-semibold mt-1.5">
                            ⏱ {course.duration} · {course.modules.reduce((a, m) => a + m.lessons.length, 0)} lecciones + Examen
                          </p>
                        </div>
                      </div>

                      <div className="p-4 pt-0 flex items-center gap-2">
                        <Link
                          href={`/cursos/${course.slug}`}
                          className="flex-1 text-center py-2 px-3 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 text-white text-xs font-bold transition"
                        >
                          ⚡ Abrir Curso
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(course)}
                          className="py-2 px-3 rounded-lg bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 text-xs font-bold transition cursor-pointer"
                          title="Eliminar curso"
                        >
                          🗑️ Borrar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ─────────────────────────────────────────────────────────────
              SECCIÓN 2: GESTIÓN DE USUARIOS, CAMBIO DE ROL Y BORRADO
          ───────────────────────────────────────────────────────────── */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/60">
              <div>
                <h2 className="text-lg font-extrabold text-[#1E3A8A]">
                  👥 Usuarios Registrados ({filteredUsers.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Cambia el rol (<code>ESTUDIANTE</code>, <code>DOCENTE</code>, <code>ADMIN</code>)
                  o elimina usuarios con <code>DELETE /api/users/:id</code>.
                </p>
              </div>

              <div className="w-full sm:w-80">
                <input
                  type="text"
                  placeholder="🔍 Buscar por nombre, apellido o correo..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-[42px] bg-white border border-slate-300 rounded-full px-4 text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-sm font-semibold text-slate-500">
                Cargando directorio de usuarios desde <code>/api/users</code>...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#1E3A8A] text-white uppercase text-[11px] tracking-wider">
                      <th className="py-3.5 px-4 font-bold">Usuario</th>
                      <th className="py-3.5 px-4 font-bold">Correo Institucional</th>
                      <th className="py-3.5 px-4 font-bold">Moodle ID</th>
                      <th className="py-3.5 px-4 font-bold">Rol Actual</th>
                      <th className="py-3.5 px-4 font-bold">Cambiar Rol</th>
                      <th className="py-3.5 px-4 font-bold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {filteredUsers.map((u) => {
                      const currentRole = normalizeRoleForSelect(u.role);
                      const isMainAdmin =
                        u.email.toLowerCase() === 'admin@iinicia.org';
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/90 transition">
                          <td className="py-4 px-4">
                            <p className="font-bold text-slate-900">
                              {u.firstName} {u.lastName}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              ID: {u.id}
                            </p>
                          </td>
                          <td className="py-4 px-4 font-mono text-[#1E3A8A] font-semibold">
                            {u.email}
                          </td>
                          <td className="py-4 px-4 font-mono">
                            {u.moodleUserId ? (
                              <span className="px-2.5 py-0.5 rounded bg-blue-50 text-[#1E3A8A] font-bold text-xs">
                                #{u.moodleUserId}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs">Sin vincular</span>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${
                                currentRole === 'ADMIN'
                                  ? 'bg-purple-100 text-purple-800'
                                  : currentRole === 'DOCENTE'
                                  ? 'bg-blue-100 text-[#1E3A8A]'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {currentRole}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <select
                              value={currentRole}
                              disabled={updatingId === u.id}
                              onChange={(e) =>
                                handleRoleChange(
                                  u,
                                  e.target.value as
                                    | 'ESTUDIANTE'
                                    | 'DOCENTE'
                                    | 'ADMIN',
                                )
                              }
                              className="h-[36px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 outline-none focus:border-[#1E3A8A] cursor-pointer disabled:opacity-50"
                            >
                              <option value="ESTUDIANTE">ESTUDIANTE</option>
                              <option value="DOCENTE">DOCENTE</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                          </td>
                          <td className="py-4 px-4 text-right">
                            <button
                              type="button"
                              disabled={updatingId === u.id || isMainAdmin}
                              onClick={() => handleDeleteUser(u)}
                              className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 text-xs font-bold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              title={
                                isMainAdmin
                                  ? 'Cuenta principal de administrador protegida'
                                  : 'Eliminar usuario'
                              }
                            >
                              🗑️ Borrar Usuario
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>

        <SiteFooter />
      </div>
    </ProtectedRoute>
  );
}
