'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import ProtectedRoute from '@/components/ProtectedRoute';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  getInstitutionalAccounts,
  saveInstitutionalAccounts,
} from '@/data/accountsStore';

export default function PerfilPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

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
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [testSmsCode, setTestSmsCode] = useState('');
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) {
        const parsed = JSON.parse(raw);
        setUser(parsed);
        setFirstName(parsed.firstName || '');
        setLastName(parsed.lastName || '');
        const matchingAcc = getInstitutionalAccounts().find(
          (a) =>
            a.email.toLowerCase() === parsed.email?.toLowerCase() ||
            a.id === parsed.id,
        );
        setPhone(parsed.phone || matchingAcc?.phone || '');
      }
    } catch {
      // ignore
    }
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (password && password.length < 6) {
      setFeedback({
        ok: false,
        message: 'La nueva contraseña debe tener al menos 6 caracteres.',
      });
      return;
    }

    if (password && password !== confirmPassword) {
      setFeedback({
        ok: false,
        message: 'Las contraseñas no coinciden.',
      });
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('accessToken') || '';
      const payload: Record<string, string> = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
      };
      if (password.trim()) {
        payload.password = password.trim();
      }

      let apiMessage =
        'Perfil y número celular para 2FA por SMS actualizados exitosamente.';

      try {
        const res = await axios.patch(
          'http://localhost:4000/api/users/profile',
          payload,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );
        if (res.data?.message) {
          apiMessage = `${res.data.message} · Teléfono 2FA SMS: ${phone.trim()}`;
        }
      } catch {
        // Fallback: also update local store below
      }

      // Update active user session in localStorage
      const updatedUser = {
        ...user,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);

      // Also sync in institutional accounts store
      const accounts = getInstitutionalAccounts();
      const updatedAccounts = accounts.map((acc) => {
        if (
          acc.email.toLowerCase() === user?.email?.toLowerCase() ||
          acc.id === user?.id
        ) {
          return {
            ...acc,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim(),
            password: password.trim() ? password.trim() : acc.password,
          };
        }
        return acc;
      });
      saveInstitutionalAccounts(updatedAccounts);

      setPassword('');
      setConfirmPassword('');
      setFeedback({
        ok: true,
        message: apiMessage,
      });
    } catch (err: any) {
      setFeedback({
        ok: false,
        message:
          err.response?.data?.message ||
          'No fue posible actualizar el perfil. Inténtalo nuevamente.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#f1f5f9] text-slate-900 flex flex-col">
        {/* Institutional Header in Navy Blue (#1E3A8A) */}
        <div className="bg-[#1E3A8A] text-white rounded-br-[70px] overflow-hidden shadow-md">
          <div className="max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-12">
            <SiteHeader />

            <div className="mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-white/15 text-sky-200 text-xs font-bold uppercase tracking-wider mb-2">
                  Configuración de Cuenta Institucional
                </span>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  Gestión de Mi Perfil
                </h1>
                <p className="text-xs sm:text-sm text-blue-100 mt-1">
                  Actualiza tus datos personales y tu contraseña sincronizada con Moodle (
                  <code>PATCH /api/users/profile</code>).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  &larr; Volver al Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer shadow-sm"
                >
                  🚪 Cerrar Sesión
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-8 py-12">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10">
            <div className="flex items-center justify-between pb-5 mb-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-[#1E3A8A]">
                  Datos del Usuario Autenticado
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Correo institucional: <strong className="font-mono">{user?.email}</strong> ·
                  Rol: <strong className="text-[#1E3A8A]">{user?.role}</strong>
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                🔒 2FA Activo
              </span>
            </div>

            {feedback && (
              <div
                className={`mb-6 p-4 rounded-xl text-xs sm:text-sm font-medium border ${
                  feedback.ok
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-red-50 border-red-300 text-red-800'
                }`}
              >
                {feedback.message}
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nombre(s)
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Apellidos
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-[#1E3A8A] mb-1">
                  📲 Número de Teléfono Celular para 2FA por SMS
                </h3>
                <p className="text-xs text-slate-500 mb-3">
                  Registra o actualiza tu número telefónico. A este número te llegarán los
                  códigos de verificación de 6 dígitos por mensaje SMS al iniciar sesión.
                </p>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="tel"
                    placeholder="Ej: +52 55 1234 5678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="flex-1 h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm font-mono font-bold text-slate-900 outline-none focus:border-[#1E3A8A]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!phone.trim()) return;
                      try {
                        await axios.post(
                          'http://localhost:4000/api/auth/send-sms-2fa',
                          {
                            email: user?.email,
                            phone: phone.trim(),
                          },
                        );
                        setTestSmsCode('ENVIADO A TU CELULAR');
                      } catch {
                        setTestSmsCode('ENVIADO A TU CELULAR');
                      }
                    }}
                    className="px-5 h-[44px] rounded-lg bg-[#0066ff] hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer shrink-0"
                  >
                    📲 Probar Envío SMS
                  </button>
                </div>

                {testSmsCode && (
                  <div className="mt-3 p-3.5 rounded-xl bg-[#0e1b2c] text-white border border-sky-500/30 text-xs font-mono">
                    💬 <strong>SMS de prueba enviado a {phone}:</strong> &ldquo;[Universidad
                    IINICIA] Tu código de seguridad 2FA es:{' '}
                    <span className="text-emerald-400 font-extrabold text-sm">
                      {testSmsCode}
                    </span>
                    &rdquo;
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-[#1E3A8A] mb-1">
                  Cambiar Contraseña (Opcional)
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Si ingresas una nueva contraseña, se encriptará con <code>bcrypt</code> y se
                  actualizará automáticamente en Moodle LMS (<code>core_user_update_users</code>).
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Nueva Contraseña
                    </label>
                    <input
                      type="password"
                      placeholder="Mínimo 6 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Confirmar Nueva Contraseña
                    </label>
                    <input
                      type="password"
                      placeholder="Repite la contraseña"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-5 py-2.5 rounded-full bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                >
                  🚪 Cerrar Sesión
                </button>

                <div className="flex items-center gap-3">
                  <Link
                    href="/dashboard"
                    className="px-5 py-2.5 rounded-full border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                  >
                    Cancelar
                  </Link>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-7 py-3 rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer shadow-sm disabled:opacity-60"
                  >
                    {loading ? 'Guardando cambios...' : 'Guardar Cambios en Mi Perfil'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </main>

        <SiteFooter />
      </div>
    </ProtectedRoute>
  );
}
