'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import IiniciaLogo from '@/components/IiniciaLogo';

export default function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) {
        setSessionUser(JSON.parse(raw));
      } else {
        setSessionUser(null);
      }
    } catch {
      setSessionUser(null);
    }
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch('http://localhost:4000/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // ignore if offline
    }
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    setSessionUser(null);
    setMobileMenuOpen(false);
    router.push('/login');
  };

  const baseNavLinks = [
    { label: 'Inicio', href: '/' },
    { label: 'Cursos', href: '/cursos' },
    { label: 'Certificaciones', href: '/certificaciones' },
    { label: 'Diplomados', href: '/diplomados' },
    { label: 'Universidad IINICIA', href: '/universidad-iinicia' },
  ];

  const isActive = (href: string) => pathname === href;

  return (
    <div className="w-full">
      <header className="flex items-start justify-between lg:justify-start lg:gap-14">
        {/* Official Logo (Light variant for dark hero header) */}
        <Link
          href="/"
          className="shrink-0 transition hover:opacity-95"
          aria-label="IINICIA Inicio"
        >
          <IiniciaLogo size="md" variant="light" />
        </Link>

        {/* Desktop Navigation matching original site 2-row layout */}
        <nav className="hidden md:flex flex-col gap-6 pt-5 text-[15px] font-medium text-white">
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            {baseNavLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`transition hover:text-[#18a3e6] ${
                  isActive(item.href)
                    ? 'text-white font-semibold'
                    : 'text-white/95'
                }`}
              >
                {item.label}
              </Link>
            ))}
            {/* Mostrar "Registrate" únicamente cuando NO hay sesión iniciada */}
            {!sessionUser && (
              <Link
                href="/registro"
                className={`transition hover:text-[#18a3e6] ${
                  isActive('/registro')
                    ? 'text-white font-semibold'
                    : 'text-white/95'
                }`}
              >
                Registrate
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            {!sessionUser ? (
              <Link
                href="/login"
                className={`transition hover:text-[#18a3e6] ${
                  isActive('/login')
                    ? 'text-white font-semibold'
                    : 'text-white/95'
                }`}
              >
                Iniciar Sesión
              </Link>
            ) : (
              <>
                <Link
                  href="/dashboard"
                  className="text-xs font-bold bg-[#0066ff] hover:bg-blue-600 text-white px-4 py-1.5 rounded-full transition"
                >
                  🎓 Mi Panel ({sessionUser.firstName})
                </Link>
                <Link
                  href="/perfil"
                  className="text-xs font-bold bg-white/15 hover:bg-white/25 text-white px-4 py-1.5 rounded-full transition"
                >
                  👤 Mi Perfil
                </Link>
                {['ADMIN', 'ADMIN_ACADEMICO', 'SUPERADMIN'].includes(
                  String(sessionUser.role || '').toUpperCase(),
                ) && (
                  <Link
                    href="/admin"
                    className="text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 px-4 py-1.5 rounded-full transition"
                  >
                    🛡️ Panel Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-bold bg-red-600/85 hover:bg-red-600 text-white px-4 py-1.5 rounded-full transition cursor-pointer"
                >
                  🚪 Cerrar Sesión
                </button>
              </>
            )}
          </div>
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden mt-3 w-11 h-10 bg-[#0066ff] hover:bg-blue-700 rounded flex flex-col items-center justify-center gap-1.5 shadow-md"
          aria-label="Abrir menú"
        >
          <span className="w-5 h-0.5 bg-white rounded-full" />
          <span className="w-5 h-0.5 bg-white rounded-full" />
          <span className="w-5 h-0.5 bg-white rounded-full" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-4 p-5 rounded-2xl bg-[#14182b]/95 border border-white/10 space-y-3 text-sm font-medium text-white">
          {baseNavLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`block py-1.5 hover:text-[#18a3e6] ${
                isActive(item.href) ? 'text-[#18a3e6] font-bold' : ''
              }`}
            >
              {item.label}
            </Link>
          ))}

          {!sessionUser ? (
            <>
              <Link
                href="/registro"
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-1.5 hover:text-[#18a3e6] ${
                  isActive('/registro') ? 'text-[#18a3e6] font-bold' : ''
                }`}
              >
                Registrate
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-1.5 hover:text-[#18a3e6] ${
                  isActive('/login') ? 'text-[#18a3e6] font-bold' : ''
                }`}
              >
                Iniciar Sesión
              </Link>
            </>
          ) : (
            <div className="pt-2 border-t border-white/10 space-y-2.5">
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-[#18a3e6] font-bold"
              >
                🎓 Mi Panel ({sessionUser.email})
              </Link>
              <Link
                href="/perfil"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-white hover:text-[#18a3e6] font-bold"
              >
                👤 Mi Perfil
              </Link>
              {['ADMIN', 'ADMIN_ACADEMICO', 'SUPERADMIN'].includes(
                String(sessionUser.role || '').toUpperCase(),
              ) && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1.5 text-amber-400 font-bold"
                >
                  🛡️ Panel Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left py-2 px-3 rounded-lg bg-red-600/80 text-white font-bold text-xs uppercase tracking-wider"
              >
                🚪 Cerrar Sesión
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
