'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import IiniciaLogo from '@/components/IiniciaLogo';

// Remediación R-01: Habilitar globalmente el envío automático de la Cookie HttpOnly en todas las peticiones Axios
axios.defaults.withCredentials = true;

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export default function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function verifySession() {
      try {
        // Purgar cualquier token JWT residual que pudiera haber quedado en localStorage de versiones previas (R-01)
        if (localStorage.getItem('accessToken')) {
          localStorage.removeItem('accessToken');
        }

        const rawUser = localStorage.getItem('user');
        if (!rawUser) {
          router.replace('/login');
          return;
        }

        const localUser = JSON.parse(rawUser);
        if (!localUser || !localUser.email || !localUser.twoFactorVerified) {
          localStorage.removeItem('user');
          router.replace('/login');
          return;
        }

        let effectiveRole = String(localUser.role || '').toUpperCase();

        // Validar firma del JWT almacenado en la Cookie HttpOnly contra GET /api/auth/me
        try {
          const meRes = await axios.get('http://localhost:4000/api/auth/me', {
            withCredentials: true,
            timeout: 4000,
          });
          if (meRes.data?.role) {
            effectiveRole = String(meRes.data.role).toUpperCase();
            const syncedUser = {
              ...localUser,
              ...meRes.data,
              twoFactorVerified: true,
            };
            delete syncedUser.password;
            delete syncedUser.twoFactorSecret;
            localStorage.setItem('user', JSON.stringify(syncedUser));
          }
        } catch (err: any) {
          if (err?.response?.status === 401) {
            localStorage.removeItem('user');
            router.replace('/login');
            return;
          }
        }

        if (requireAdmin) {
          const isAdmin = ['ADMIN', 'ADMIN_ACADEMICO', 'SUPERADMIN'].includes(
            effectiveRole,
          );
          if (!isAdmin) {
            router.replace('/dashboard');
            return;
          }
        }

        if (mounted) {
          setAuthorized(true);
        }
      } catch {
        router.replace('/login');
      }
    }

    verifySession();
    return () => {
      mounted = false;
    };
  }, [router, requireAdmin]);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center p-6 text-slate-800">
        <div className="p-8 bg-white rounded-xl shadow-md flex flex-col items-center gap-4 border border-slate-200">
          <IiniciaLogo size="md" variant="dark" />
          <p className="text-xs font-semibold text-[#1E3A8A] mt-2">
            Verificando Cookie HttpOnly firmada y permisos RBAC...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
