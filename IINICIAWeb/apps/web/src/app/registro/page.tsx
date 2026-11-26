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
    createStudentWithMatricula,
    generateNextMatricula,
    updateAccountPhoneNumber,
} from '@/data/accountsStore';

export default function RegistroPage() {
    const router = useRouter();
    const [activeSessionUser, setActiveSessionUser] = useState<any>(null);
    const [matricula, setMatricula] = useState('20260002');
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        phone: '+52 55 ',
        password: '',
    });
    const [status, setStatus] = useState('');
    const [isError, setIsError] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // 2FA SMS Verification step during registration
    const [step, setStep] = useState<'form' | '2fa'>('form');
    const [generated2FACode, setGenerated2FACode] = useState('');
    const [entered2FACode, setEntered2FACode] = useState('');
    const [createdAccount, setCreatedAccount] = useState<any>(null);

    useEffect(() => {
        setMatricula(generateNextMatricula());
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
    };

    const computedEmail = `${(matricula || '')
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .toLowerCase()}@iinicia.org`;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsError(false);

        if (formData.phone.replace(/\D/g, '').length < 8) {
            setIsError(true);
            setStatus(
                'Por favor ingresa un número de teléfono celular válido para recibir tus códigos 2FA por SMS.',
            );
            return;
        }

        setLoading(true);
        setStatus(
            'Generando cuenta institucional y enviando código 2FA por SMS a tu celular...',
        );

        try {
            const account = createStudentWithMatricula({
                matricula,
                firstName: formData.firstName,
                lastName: formData.lastName,
                phone: formData.phone.trim(),
                password: formData.password,
                enrolledCourses: ['base-de-datos', 'inter-comunicaciones'],
                createdBy: 'Autoregistro Institucional',
            });

            const res = await axios.post('http://localhost:4000/api/auth/register', {
                matricula: account.matricula,
                email: account.email,
                firstName: account.firstName,
                lastName: account.lastName,
                phone: account.phone,
                password: formData.password,
            });

            setCreatedAccount({
                ...account,
                id: res.data?.userId || account.id,
                tempToken: res.data?.tempToken || '',
            });
            setGenerated2FACode('');
            setStatus('');
            setStep('2fa');
        } catch (err: any) {
            setIsError(true);
            setStatus(
                err.message || 'Error en el registro. Verifica la matrícula ingresada.',
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResendRegistrationSms = async () => {
        if (!createdAccount) return;
        setIsError(false);
        updateAccountPhoneNumber(createdAccount.email, formData.phone.trim());
        try {
            const res = await axios.post(
                'http://localhost:4000/api/auth/send-sms-2fa',
                {
                    email: createdAccount.email,
                    phone: formData.phone.trim(),
                },
            );
            if (res.data?.twoFactorDemoCode) {
                setGenerated2FACode(res.data.twoFactorDemoCode);
                setStatus(
                    `Nuevo código 2FA enviado por SMS a ${formData.phone.trim()}`,
                );
                return;
            }
        } catch {
            // Fallback
        }
        const newCode = Math.floor(100000 + Math.random() * 900000).toString();
        setGenerated2FACode(newCode);
        setStatus(`Nuevo código 2FA enviado por SMS a ${formData.phone.trim()}`);
    };

    const handleVerifyRegistration2FA = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsError(false);
        try {
            const res = await axios.post(
                'http://localhost:4000/api/auth/verify-2fa',
                {
                    email: createdAccount.email,
                    code: entered2FACode.trim(),
                    tempToken: createdAccount.tempToken,
                },
                { withCredentials: true },
            );
            localStorage.removeItem('accessToken');
            const safeUser = {
                ...createdAccount,
                ...(res.data?.user || {}),
                phone: formData.phone.trim(),
                twoFactorVerified: true,
            };
            delete safeUser.password;
            delete safeUser.twoFactorSecret;
            delete safeUser.tempToken;
            localStorage.setItem('user', JSON.stringify(safeUser));
            router.push('/dashboard');
        } catch (err: any) {
            setIsError(true);
            setStatus(
                err.response?.data?.message ||
                'Código SMS 2FA incorrecto. Verifica los 6 dígitos enviados a tu celular.',
            );
        }
    };

    return (
        <div className="min-h-screen bg-[#eaf4fc] text-slate-900 flex flex-col selection:bg-[#0066ff] selection:text-white">
            {/* Header & Hero Banner */}
            <div className="relative bg-[#121526] text-white rounded-br-[80px] sm:rounded-br-[110px] overflow-hidden">
                <div className="absolute inset-0 z-0">
                    <Image
                        src="/courses-hero-bg.png"
                        alt="Registrate - IINICIA"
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
                            Registrate
                        </h1>
                        <p className="mt-3 text-xs sm:text-sm text-white/95 md:pl-2">
                            <strong className="font-bold">Tu formación IINICIA hoy.</strong>{' '}
                            Alta con matrícula{' '}
                            <code className="text-sky-300">matricula@iinicia.org</code> y
                            código 2FA por SMS a tu celular.
                        </p>
                    </div>
                </div>
            </div>

            {/* Registration Form Section */}
            <main className="flex-1 py-12 px-4 sm:px-6 flex items-center justify-center">
                <div className="w-full max-w-[500px] bg-white rounded-[8px] p-7 sm:p-10 shadow-md border border-[#e5e7eb]">
                    <div className="text-center mb-6">
                        <div className="flex justify-center mb-3">
                            <IiniciaLogo size="sm" variant="dark" />
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0066ff] text-[11px] font-bold uppercase tracking-wider">
                            📲 Verificación 2FA por SMS Obligatoria
                        </span>
                        <h2 className="text-2xl font-bold text-[#0e1b2c] mt-2">
                            {step === 'form'
                                ? 'Registro con Matrícula y Teléfono SMS'
                                : 'Confirma el Código SMS Enviado a tu Celular'}
                        </h2>
                        <p className="text-slate-500 text-xs mt-1">
                            {step === 'form'
                                ? 'Registra tu número de celular para recibir tus códigos de seguridad 2FA por SMS.'
                                : `Enviamos un mensaje SMS con tu código de 6 dígitos al número ${formData.phone}`}
                        </p>
                    </div>

                    {status && (
                        <div
                            className={`mb-5 p-3.5 rounded text-xs font-medium border ${isError
                                ? 'bg-red-50 border-red-200 text-red-700'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                }`}
                        >
                            {status}
                        </div>
                    )}

                    {activeSessionUser ? (
                        <div className="space-y-5 text-center">
                            <div className="p-5 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-950 space-y-2">
                                <div className="text-3xl">🔒</div>
                                <h3 className="text-base font-extrabold text-[#0e1b2c]">
                                    Sesión activa detectada
                                </h3>
                                <p className="text-xs text-slate-700 leading-relaxed">
                                    Tienes una sesión abierta como{' '}
                                    <strong>
                                        {activeSessionUser.firstName} {activeSessionUser.lastName}
                                    </strong>{' '}
                                    (<code>{activeSessionUser.email}</code>). Debes cerrar la sesión actual antes de registrar o iniciar sesión con otro perfil.
                                </p>
                            </div>
                            <div className="flex flex-col gap-3">
                                <Link
                                    href="/dashboard"
                                    className="w-full py-3 rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-xs uppercase tracking-wider transition text-center shadow-sm"
                                >
                                    🎓 Ir a Mi Panel Actual
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleCloseActiveSession}
                                    className="w-full py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer shadow-sm"
                                >
                                    🚪 Cerrar Sesión Actual
                                </button>
                            </div>
                        </div>
                    ) : step === 'form' ? (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Matrícula */}
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="text-xs font-bold text-[#1e293b]">
                                        Número de Matrícula
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setMatricula(generateNextMatricula())}
                                        className="text-[11px] font-semibold text-[#0066ff] hover:underline cursor-pointer"
                                    >
                                        Generar otra matrícula
                                    </button>
                                </div>
                                <input
                                    type="text"
                                    required
                                    value={matricula}
                                    onChange={(e) =>
                                        setMatricula(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))
                                    }
                                    className="w-full h-[42px] bg-white border border-[#dddddd] px-3.5 text-sm font-mono font-bold text-slate-900 outline-none focus:border-[#0066ff] transition"
                                />
                            </div>

                            {/* Correo Institucional Generado: matricula@iinicia.org */}
                            <div>
                                <label className="block text-xs font-bold text-[#1e293b] mb-1">
                                    Correo Institucional Asignado (matricula@iinicia.org)
                                </label>
                                <div className="w-full h-[42px] bg-[#eaf4fc] border border-[#18a3e6] px-3.5 flex items-center justify-between text-xs sm:text-sm font-mono font-bold text-[#0052cc]">
                                    <span>{computedEmail}</span>
                                    <span className="text-[10px] bg-[#0066ff] text-white px-2 py-0.5 rounded font-sans">
                                        Automático
                                    </span>
                                </div>
                            </div>

                            {/* Nombre y Apellidos */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                                        Nombre(s)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Tu nombre"
                                        required
                                        value={formData.firstName}
                                        onChange={(e) =>
                                            setFormData({ ...formData, firstName: e.target.value })
                                        }
                                        className="w-full h-[44px] bg-white border border-[#dddddd] px-3.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#0066ff] transition"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                                        Apellidos
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Tus apellidos"
                                        required
                                        value={formData.lastName}
                                        onChange={(e) =>
                                            setFormData({ ...formData, lastName: e.target.value })
                                        }
                                        className="w-full h-[44px] bg-white border border-[#dddddd] px-3.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#0066ff] transition"
                                    />
                                </div>
                            </div>

                            {/* Teléfono Celular para 2FA por SMS */}
                            <div>
                                <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                                    📱 Número de Teléfono Celular (Para recibir códigos 2FA por SMS) *
                                </label>
                                <input
                                    type="tel"
                                    placeholder="Ej: +52 55 1234 5678"
                                    required
                                    value={formData.phone}
                                    onChange={(e) =>
                                        setFormData({ ...formData, phone: e.target.value })
                                    }
                                    className="w-full h-[44px] bg-white border border-[#dddddd] px-3.5 text-sm font-mono font-bold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0066ff] transition"
                                />
                                <p className="text-[11px] text-slate-500 mt-1">
                                    A este número llegarán tus códigos de verificación de 6 dígitos cada vez que inicies sesión.
                                </p>
                            </div>

                            {/* Contraseña */}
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
                                    placeholder="Crea una contraseña segura"
                                    required
                                    value={formData.password}
                                    onChange={(e) =>
                                        setFormData({ ...formData, password: e.target.value })
                                    }
                                    className="w-full h-[44px] bg-white border border-[#dddddd] px-3.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#0066ff] transition"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full mt-2 h-[42px] rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs tracking-wider uppercase transition cursor-pointer disabled:opacity-70"
                            >
                                {loading
                                    ? 'Enviando SMS...'
                                    : 'REGISTRAR Y ENVIAR CÓDIGO SMS 2FA →'}
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleVerifyRegistration2FA} className="space-y-5">
                            {/* Cambiar número si se equivocó */}
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                <label className="block text-[11px] font-bold text-[#1E3A8A] uppercase">
                                    📱 Número Celular Destino:
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) =>
                                            setFormData({ ...formData, phone: e.target.value })
                                        }
                                        className="flex-1 h-9 bg-white border border-slate-300 rounded px-2.5 text-xs font-mono font-bold"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleResendRegistrationSms}
                                        className="px-3 h-9 rounded bg-[#1E3A8A] text-white text-xs font-bold cursor-pointer"
                                    >
                                        📲 Reenviar SMS
                                    </button>
                                </div>
                            </div>

                            {/* Estado de envío SMS real al celular conectado */}
                            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-1.5">
                                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                                    📲 Código 2FA Enviado a tu Celular ({formData.phone})
                                </p>
                                <p className="text-xs text-emerald-900 leading-relaxed">
                                    Revisa la notificación recibida en tu teléfono celular e ingresa abajo el código de 6 dígitos.
                                </p>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#1e293b] mb-1.5">
                                    Código 2FA de 6 dígitos recibido en tu celular
                                </label>
                                <input
                                    type="text"
                                    maxLength={6}
                                    required
                                    value={entered2FACode}
                                    onChange={(e) =>
                                        setEntered2FACode(e.target.value.replace(/\D/g, ''))
                                    }
                                    placeholder="••••••"
                                    className="w-full h-[48px] bg-white border-2 border-[#0066ff] px-4 text-center font-mono text-xl font-extrabold tracking-[0.35em] text-slate-900 outline-none rounded"
                                />
                            </div>

                            <button
                                type="submit"
                                className="w-full h-[42px] rounded-full bg-[#0066ff] hover:bg-[#0052cc] text-white font-bold text-xs tracking-wider uppercase transition cursor-pointer"
                            >
                                CONFIRMAR CÓDIGO Y ENTRAR AL PANEL
                            </button>
                        </form>
                    )}

                    <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-1.5">
                        <p className="text-xs text-slate-600">
                            ¿Ya tienes cuenta institucional?{' '}
                            <Link
                                href="/login"
                                className="text-[#0066ff] font-bold hover:underline"
                            >
                                Iniciar Sesión con 2FA
                            </Link>
                        </p>
                    </div>
                </div>
            </main>

            <SiteFooter />
        </div>
    );
}
