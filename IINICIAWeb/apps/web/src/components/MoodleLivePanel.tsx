'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';

interface MoodleStatusData {
  connected: boolean;
  moodleBaseUrl: string;
  restEndpoint: string;
  sitename: string;
  username: string;
  fullname: string;
  release: string;
  version: string;
  totalCourses: number;
  courses: {
    id: number;
    shortname: string;
    fullname: string;
    summary: string;
    moodleUrl: string;
    slug: string;
  }[];
}

export default function MoodleLivePanel() {
  const [status, setStatus] = useState<MoodleStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMoodleStatus = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('http://localhost:4000/api/moodle/status');
      setStatus(res.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'No se pudo consultar /api/moodle/status en el puerto 4000.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMoodleStatus();
  }, []);

  return (
    <section className="rounded-2xl border-2 border-[#18a3e6] bg-white shadow-sm overflow-hidden">
      <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0e1b2c] to-[#1E3A8A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                status?.connected
                  ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                  : 'bg-amber-500/20 border border-amber-400 text-amber-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  status?.connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              {status?.connected
                ? `Moodle REST API Conectada · Moodle ${status.release}`
                : 'Verificando Moodle REST API...'}
            </span>
            <code className="text-[11px] text-sky-300 bg-white/10 px-2.5 py-0.5 rounded">
              http://localhost:8080/webservice/rest/server.php
            </code>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold">
            🎓 Integración en Vivo con Campus Moodle LMS ({status?.sitename || 'http://localhost:8080'})
          </h2>
          <p className="text-xs text-blue-100 mt-0.5">
            Todos los usuarios, matrículas (<code className="text-sky-200">core_user_create_users</code>),
            inscripciones (<code className="text-sky-200">enrol_manual_enrol_users</code>), cursos (
            <code className="text-sky-200">core_course_create_courses</code>), contenidos (
            <code className="text-sky-200">core_course_get_contents</code>) y calificaciones (
            <code className="text-sky-200">gradereport_user_get_grade_items</code>) están vinculados en
            tiempo real con Moodle.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={fetchMoodleStatus}
            disabled={loading}
            className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
          >
            {loading ? 'Sincronizando...' : '🔄 Refrescar API Moodle'}
          </button>
          <a
            href="http://localhost:8080"
            target="_blank"
            rel="noreferrer"
            className="px-5 py-2 rounded-full bg-[#18a3e6] hover:bg-sky-500 text-white text-xs font-extrabold uppercase tracking-wider transition shadow-sm"
          >
            🌐 Abrir Moodle (8080) &rarr;
          </a>
        </div>
      </div>

      <div className="p-6">
        {error ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold">⚠️ {error}</p>
              <p className="mt-0.5">
                Asegúrate de que tus contenedores Docker (<code>http://localhost:8080</code>) y la
                Terminal 2 (<code>npm run start:dev</code> en puerto 4000) estén activos.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchMoodleStatus}
              className="px-4 py-2 rounded-lg bg-[#1E3A8A] text-white font-bold text-xs cursor-pointer shrink-0"
            >
              Reintentar Conexión
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-b border-slate-100 pb-3">
              <div>
                <strong>Cursos Reales Sincronizados desde Moodle (`core_course_get_courses`):</strong>{' '}
                <span className="font-bold text-[#1E3A8A]">
                  {status?.courses?.length || 0} materias activas en localhost:8080
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                Usuario WebService: <strong>{status?.fullname}</strong> ({status?.username})
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(status?.courses || []).map((mc) => (
                <div
                  key={mc.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-[#1E3A8A] transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#1E3A8A] text-[10px] font-extrabold font-mono">
                        Moodle ID #{mc.id} · {mc.shortname}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        En Línea
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#0e1b2c]">
                      {mc.fullname}
                    </h3>
                    {mc.summary && (
                      <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                        {mc.summary.replace(/<[^>]+>/g, '')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200/80">
                    <Link
                      href={`/dashboard/curso/${mc.id}`}
                      className="flex-1 text-center py-2 px-2.5 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 text-white text-[11px] font-bold transition"
                    >
                      📊 Ver vía API REST
                    </Link>
                    <a
                      href={mc.moodleUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2 px-3 rounded-lg bg-white hover:bg-slate-100 text-[#1E3A8A] border border-slate-300 text-[11px] font-bold transition"
                      title="Abrir directamente en Moodle (localhost:8080)"
                    >
                      🌐 Abrir en 8080
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
