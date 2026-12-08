import React, { useEffect, useState } from 'react';
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router';
import { fetchSession, loginUser, logout } from '@/lib/api';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LanguageSwitcher, useI18n } from '@/i18n';

export const Route = createFileRoute('/admin_/login')({
  beforeLoad: async () => {
    if (typeof window === 'undefined') return;
    const session = await fetchSession().catch(() => null);
    if (session?.authenticated) {
      const isAdmin = (session.user?.role ?? '').toUpperCase() === 'ADMIN';
      throw redirect({ to: isAdmin ? '/admin' : '/screener', replace: true });
    }
  },
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchSession()
      .then((session) => {
        if (cancelled) return;
        if (session?.authenticated) {
          const isAdmin = (session.user?.role ?? '').toUpperCase() === 'ADMIN';
          router.navigate({ to: isAdmin ? '/admin' : '/screener', replace: true });
          return;
        }
        setCheckingSession(false);
      })
      .catch(() => {
        if (!cancelled) setCheckingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (checkingSession) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-primary text-main">
        <div className="h-7 w-7 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin" />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    if (cleanEmail !== email) setEmail(cleanEmail);
    if (cleanPassword !== password) setPassword(cleanPassword);
    setLoading(true);
    setError(null);
    try {
      const user = await loginUser(cleanEmail, cleanPassword);
      if ((user.role ?? '').toUpperCase() !== 'ADMIN') {
        await logout();
        setError(t('auth.admin.errNoAdminAccess'));
        setLoading(false);
        return;
      }
      await router.navigate({ to: '/admin', replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.admin.errSignInFailed'));
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-primary bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(23,61,154,0.35),rgba(7,21,34,0))] px-4">
      <div className="absolute top-4 right-4 z-20">
        <LanguageSwitcher variant="compact" />
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(22,143,214,0.08)_0%,transparent_70%)] pointer-events-none" />

      <div className="w-full max-w-[420px] relative">
        <form
          onSubmit={handleSubmit}
          className="relative bg-[#0B1E33]/80 backdrop-blur-xl rounded-2xl p-8 md:p-10 shadow-2xl overflow-hidden"
          style={{
            border: '1px solid rgba(26,54,84,0.6)',
            boxShadow: '0 0 80px rgba(22,143,214,0.06), 0 32px 64px rgba(0,0,0,0.4)',
          }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-[2px]"
            style={{
              background: 'linear-gradient(90deg, transparent 0%, #173D9A 15%, #168FD6 40%, #24C4E8 65%, #BCEFFF 80%, transparent 100%)',
            }}
          />

          <div className="text-center mb-8">
            <div className="flex justify-center mb-5 relative">
              <div className="absolute inset-0 flex justify-center items-center">
                <div className="w-20 h-20 rounded-full bg-[radial-gradient(circle,rgba(22,143,214,0.15)_0%,transparent_70%)]" />
              </div>
              <BrandLogo lockup="symbol" theme="dark" size={64} priority />
            </div>

            <h1
              className="text-[22px] font-bold tracking-tight"
              style={{
                background: 'linear-gradient(180deg, #F7FBFF 0%, #C5D8EA 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {t('auth.admin.title')}
            </h1>

            <p className="text-[13px] text-[#7A96B2] mt-3 max-w-[280px] mx-auto leading-relaxed">
              {t('auth.admin.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#1A3654] to-transparent" />
            <span className="text-[10px] text-[#4A6A84] uppercase tracking-widest font-medium">
              {t('auth.admin.divider')}
            </span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#1A3654] to-transparent" />
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-ask/10 border border-[#F6465D]/20 text-ask text-xs flex items-start gap-2">
              <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-[11px] font-semibold text-[#7A96B2] uppercase tracking-wide mb-1.5">
                {t('auth.admin.emailLabel')}
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value.replace(/\s+/g, ''))}
                onBlur={(e) => setEmail(e.target.value.trim())}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D2440] border border-[#1A3654] text-sm text-main placeholder-[#4A6A84] focus:outline-none focus:border-[#168FD6] transition"
                placeholder="admin@example.com"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-[11px] font-semibold text-[#7A96B2] uppercase tracking-wide mb-1.5">
                {t('auth.admin.passwordLabel')}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={(e) => setPassword(e.target.value.trim())}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0D2440] border border-[#1A3654] text-sm text-main placeholder-[#4A6A84] focus:outline-none focus:border-[#168FD6] transition"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div
            className="mt-6 p-[1px] rounded-2xl transition-all duration-300 hover:shadow-[0_0_28px_rgba(22,143,214,0.2)]"
            style={{ background: 'linear-gradient(135deg, #1A3654 0%, #168FD6 50%, #24C4E8 100%)' }}
          >
            <button
              type="submit"
              disabled={loading}
              className={`w-full h-[48px] rounded-[15px] flex items-center justify-center gap-3 bg-[#0D2440] hover:bg-[#0F2A4A] text-[15px] font-semibold text-white/90 hover:text-white transition-all duration-300 ${
                loading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer active:scale-[0.99]'
              }`}
            >
              {loading ? t('auth.admin.signingIn') : t('auth.admin.signIn')}
            </button>
          </div>

          <p className="mt-6 text-center text-[11px] text-[#5A7A94] leading-relaxed">
            {t('auth.admin.footerNote')}
          </p>
        </form>
      </div>
    </div>
  );
}
