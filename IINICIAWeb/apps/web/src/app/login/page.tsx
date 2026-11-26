'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import axios from 'axios';
import IiniciaLogo from '@/components/IiniciaLogo';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  findAccountByIdentifier,
  InstitutionalAccount,
  updateAccountPhoneNumber,
} from '@/data/accountsStore';

export default function LoginPage() {
  const router = useRouter();
  const [activeSessionUser, setActiveSessionUser] = useState<any>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.email) {
          setActiveSessionUser(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const handleCloseActiveSession = async () => {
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
    setActiveSessionUser(null);
    setStep('credentials');
    setIdentifier('');
    setPassword('');
    setError('');
  };

  // 2FA SMS Step state
  const [step, setStep] = useState<'credentials' | '2fa'>('credentials');
  const [pendingUser, setPendingUser] = useState<InstitutionalAccount | any>(
    null,
  );
  const [phoneInput, setPhoneInput] = useState('');
  const [smsDeliveryInfo, setSmsDeliveryInfo] = useState<{
    realNetworkDelivery: boolean;
    detail: string;
  } | null>(null);
  const [generated2FACode, setGenerated2FACode] = useState('');
  const [entered2FACode, setEntered2FACode] = useState('');
  const [tempToken, setTempToken] = useState('');
  const [useBackend2FA, setUseBackend2FA] = useState(false);
  const [sendingSms, setSendingSms] = useState(false);

  const handleSendSmsToPhone = async (
    targetEmail: string,
    targetPhone: string,
  ) => {
    const cleanPhone = targetPhone.trim();
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
      setError(
        'Ingresa un número de celular válido de 10 dígitos (ej. 5512345678).',
      );
      return;
    }

    setError('');
    setSendingSms(true);
    updateAccountPhoneNumber(targetEmail, cleanPhone);
    setPendingUser((prev: any) => ({ ...prev, phone: cleanPhone }));

    try {
      const res = await axios.post(
        'http://localhost:4000/api/auth/send-sms-2fa',
        {
          email: targetEmail,
          phone: cleanPhone,
        },
      );
      if (res.data) {
        if (res.data.twoFactorDemoCode) {
          setGenerated2FACode(res.data.twoFactorDemoCode);
        }
        setEntered2FACode('');
        setUseBackend2FA(true);
        const deliv = res.data.smsDelivery;
        setSmsDeliveryInfo({
          realNetworkDelivery: Boolean(deliv?.realNetworkDelivery),
          detail:
            deliv?.providerDetail ||
            `Código 2FA enviado a tu celular (${res.data.phone || cleanPhone}).`,
        });
        setSendingSms(false);
        return;
      }
    } catch {
      setError(
        'No se pudo contactar al Backend en el puerto 4000 (Terminal 2) para enviar el mensaje a tu celular.',
      );
    }
    setSendingSms(false);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const cleanId = identifier.trim();
    const normalizedEmail = cleanId.includes('@')
      ? cleanId.toLowerCase()
      : `${cleanId.toLowerCase()}@iinicia.org`;

    try {
      const localMatch = findAccountByIdentifier(cleanId);

      // 1. Validate strictly against Backend API (Port 4000) — Remediación C-01 & C-02
      const res = await axios.post('http://localhost:4000/api/auth/login', {
        email: normalizedEmail,
        password,
      });

      if (res.data?.requires2FA) {
        const initialPhone =
          localMatch?.phone || res.data.phone || res.data.user?.phone || '';
        setPhoneInput(initialPhone);
        setPendingUser({
          ...(localMatch || {}),
          ...(res.data.user || {}),
          email: res.data.email || normalizedEmail,
          phone: initialPhone,
        });
        const deliv = res.data.smsDelivery;
        if (deliv) {
          setSmsDeliveryInfo({
            realNetworkDelivery: Boolean(deliv.realNetworkDelivery),
            detail: deliv.providerDetail,
          });
        } else {
          setSmsDeliveryInfo(null);
        }
        setTempToken(res.data.tempToken || '');
        setUseBackend2FA(true);
        setStep('2fa');
        setLoading(false);
        return;
      }

      setError(
        'No se encontró la cuenta o las credenciales son incorrectas. Verifica tu matrícula o correo @iinicia.org.',
      );
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'No se encontró la cuenta o las credenciales son incorrectas.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const cleanCode = entered2FACode.trim();
      if (cleanCode.length !== 6) {
        setError('El código SMS 2FA debe tener exactamente 6 dígitos.');
        setLoading(false);
        return;
      }

      if (phoneInput.trim()) {
        updateAccountPhoneNumber(pendingUser.email, phoneInput.trim());
      }

      // Remediación C-01, H-03 y R-01: Verificación estricta contra /api/auth/verify-2fa.
      // El JWT se recibe exclusivamente por Cookie HttpOnly (SameSite=Strict) y NUNCA se guarda en localStorage.
      const res = await axios.post(
        'http://localhost:4000/api/auth/verify-2fa',
        {
          email: pendingUser.email,
          code: cleanCode,
          tempToken,
        },
        { withCredentials: true },
      );
      localStorage.removeItem('accessToken');
      const safeUser = {
        ...res.data.user,
        phone: phoneInput.trim() || res.data.user?.phone,
        twoFactorVerified: true,
      };
      delete safeUser.password;
      delete safeUser.twoFactorSecret;
      localStorage.setItem('user', JSON.stringify(safeUser));
      router.push('/dashboard');
      return;
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Error al validar el código SMS 2FA. Inténtalo de nuevo.',
      );
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (email: string, pass: string) => {
    setIdentifier(email);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#eaf4fc] text-slate-900 flex flex-col selection:bg-[#0066ff] selection:text-white">
      {/* Header & Hero Banner */}
      <div className="relative bg-[#121526] text-white rounded-br-[80px] sm:rounded-br-[110px] overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/courses-hero-bg.png"
            alt="Iniciar Sesión - IINICIA"
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#101324]/40" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-6 sm:px-12 pt-5 pb-14">
          <SiteHeader />

          <div className="mt-10 md:pl-[165px]">
            <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight">
              Iniciar Sesión
            </h1>
            <p className="mt-3 text-xs sm:text-sm text-white/95 md:pl-2">
              <strong className="font-bold">
                Acceso Institucional con 2FA en tu Celular.
              </strong>{' '}
              Recibe tu código de 6 dígitos directamente en tu teléfono.
            </p>
          </div>
        </div>
      </div>

      {/* Login & 2FA Form Section */}
      <main className="flex-1 py-12 px-4 sm:px-6 flex items-center justify-center">
        <div className="w-full max-w-[500px] bg-white rounded-[8px] p-7 sm:p-10 shadow-md border border-[#e5e7eb]">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-3">
              <IiniciaLogo size="sm" variant="dark" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0066ff] text-[11px] font-bold uppercase tracking-wider">
              📲 Seguridad 2FA por SMS a tu Celular
            </span>
            <h2 className="text-2xl font-bold text-[#0e1b2c] mt-2">
              {step === 'credentials'
                ? 'Acceso a la Plataforma'
                : 'Verificación 2FA en tu Celular'}
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              {step === 'credentials'
                ? 'Ingresa tu correo @iinicia.org o número de matrícula.'
                : `Cuenta: ${pendingUser?.email}`}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          {activeSessionUser ? (
            /* ─── BLOQUEO DE NUEVO LOGIN MIENTRAS EXISTA UNA SESIÓN ACTIVA ─── */
            <div className="space-y-5 text-center">
              <div className="p-5 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-950 space-y-2">
                <div className="text-3xl">🔒</div>
                <h3 className="text-base font-extrabold text-[#0e1b2c]">
                  Ya tienes una sesión iniciada
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Actualmente hay una sesión activa con el perfil de{' '}
                  <strong>
                    {activeSessionUser.firstName} {activeSessionUser.lastName}
                  </strong>{' '}
                  (<code className="text-[#1E3A8A] font-bold">{activeSessionUser.email}</code> · Rol:{' '}
                  <strong>{activeSessionUser.role}</strong>).
                </p>
                <p className="text-xs font-semibold text-amber-900">
                  Por seguridad institucional, no es posible iniciar otra sesión hasta que cierres la sesión actual.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <Link
                  href="/dashboard"
                  className="w-full py-3 rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-xs uppercase tracking-wider transition text-center shadow-sm"
                >
                  🎓 Continuar en Mi Panel Actual
                </Link>
                <button
                  type="button"
                  onClick={handleCloseActiveSession}
                  className="w-full py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer shadow-sm"
                >
                  🚪 Cerrar Sesión Actual para Cambiar de Perfil
                </button>
              </div>
            </div>
          ) : step === 'credentials' ? (
            <>
              <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                    Matrícula o Correo Institucional (@iinicia.org)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: 20260001@iinicia.org o profesor@iinicia.org"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full h-[44px] bg-white border border-[#dddddd] px-3.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#0066ff] transition"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-[#1e293b]">
                      Contraseña
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[11px] font-semibold text-[#0066ff] hover:underline"
                    >
                      {showPassword ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-[44px] bg-white border border-[#dddddd] px-3.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#0066ff] transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 h-[42px] rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs tracking-wider uppercase transition cursor-pointer disabled:opacity-70"
                >
                  {loading
                    ? 'Enviando código a tu celular...'
                    : 'CONTINUAR Y ENVIAR CÓDIGO A MI CELULAR →'}
                </button>
              </form>

              {/* Footer link to Registration */}
              <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-600">
                  ¿Aún no tienes cuenta institucional?{' '}
                  <Link
                    href="/registro"
                    className="text-[#0066ff] font-bold hover:underline"
                  >
                    Registrate
                  </Link>
                </p>
              </div>
            </>
          ) : (
            /* ─── STEP 2: VERIFICACIÓN 2FA EN EL CELULAR ─── */
            <form onSubmit={handleVerify2FA} className="space-y-5">
              {/* 1. Ingresar Número Celular y Enviar SMS */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="block text-xs font-extrabold text-[#1E3A8A] uppercase tracking-wider">
                  📱 1. Número de Celular para Recibir tu Código 2FA
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="tel"
                    placeholder="Ej: 5512345678"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="flex-1 h-[42px] bg-white border border-slate-300 rounded-lg px-3 text-sm font-mono font-bold text-slate-900 outline-none focus:border-[#0066ff]"
                  />
                  <button
                    type="button"
                    disabled={sendingSms}
                    onClick={() =>
                      handleSendSmsToPhone(pendingUser?.email, phoneInput)
                    }
                    className="px-4 h-[42px] rounded-lg bg-[#1E3A8A] hover:bg-blue-900 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {sendingSms ? 'Enviando...' : '📲 Enviar Código al Celular'}
                  </button>
                </div>

                {smsDeliveryInfo && (
                  <div
                    className={`mt-2 p-3 rounded-lg border text-xs leading-relaxed ${
                      smsDeliveryInfo.realNetworkDelivery
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    <p className="font-bold">
                      {smsDeliveryInfo.realNetworkDelivery
                        ? '✅ Código 2FA enviado a tu celular'
                        : '⚠️ Conecta tu celular por USB:'}
                    </p>
                    <p className="mt-0.5">{smsDeliveryInfo.detail}</p>
                  </div>
                )}
              </div>

              {/* 2. Input de los 6 dígitos que llegaron al celular */}
              <div>
                <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                  2. Ingresa el código de 6 dígitos que apareció en tu celular
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="••••••"
                  required
                  value={entered2FACode}
                  onChange={(e) =>
                    setEntered2FACode(e.target.value.replace(/\D/g, ''))
                  }
                  className="w-full h-[48px] bg-white border-2 border-[#0066ff] px-4 text-center font-mono text-xl font-extrabold tracking-[0.35em] text-slate-900 outline-none rounded"
                />
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[42px] rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs tracking-wider uppercase transition cursor-pointer"
                >
                  {loading
                    ? 'Validando código...'
                    : 'VERIFICAR CÓDIGO E INICIAR SESIÓN'}
                </button>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('credentials');
                      setError('');
                    }}
                    className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                  >
                    &larr; Cambiar de cuenta
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSendSmsToPhone(pendingUser?.email, phoneInput)
                    }
                    className="text-[#0066ff] hover:underline font-semibold cursor-pointer"
                  >
                    Reenviar código al celular
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
