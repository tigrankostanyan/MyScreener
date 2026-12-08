import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  ReceiptText,
  FileText,
  Globe,
  Sparkles,
  ListOrdered,
  MessageSquareQuote,
  Send,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  LogOut,
  Menu,
  X,
  Wrench,
} from 'lucide-react';
import { useApp } from '@/providers/AppProviders';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { LanguageSwitcher } from '@/i18n';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface AdminShellProps {
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({ children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useApp();
  const { site } = useSiteBranding();
  const [pagesOpen, setPagesOpen] = useState(true);
  const [systemOpen, setSystemOpen] = useState(
    pathname.startsWith('/admin/deliveries') || pathname.startsWith('/admin/diagnostics'),
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (to: string, exact = false) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);

  const navLinkClass = (active: boolean) =>
    `relative flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13.5px] font-medium outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-[#24C4E8]/40 transition-colors border ${
      active
        ? 'bg-white/[0.07] text-slate-100 font-semibold border-white/[0.06] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-[#24C4E8]'
        : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
    }`;

  const subLinkClass = (active: boolean) =>
    `relative flex items-center gap-2.5 pl-10 pr-3.5 py-2.5 rounded-lg text-[13px] font-medium outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-[#24C4E8]/40 transition-colors border ${
      active
        ? 'bg-white/[0.07] text-slate-100 font-semibold border-white/[0.06] before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-[2.5px] before:rounded-full before:bg-[#24C4E8]'
        : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
    }`;

  const closeMobile = () => setMobileOpen(false);

  const pageTitle = (() => {
    if (pathname === '/admin') return 'Dashboard';
    if (pathname.startsWith('/admin/users')) return 'Users';
    if (pathname.startsWith('/admin/payments')) return 'Payments';
    if (pathname.startsWith('/admin/plans')) return 'Pricing Plans';
    if (pathname.startsWith('/admin/pages/site')) return 'Website / General & Logo';
    if (pathname.startsWith('/admin/pages/hero')) return 'Website / Home Hero';
    if (pathname.startsWith('/admin/pages/steps')) return 'Website / How It Works';
    if (pathname.startsWith('/admin/pages/reviews')) return 'Website / Reviews';
    if (pathname.startsWith('/admin/deliveries')) return 'System / Alert Deliveries';
    if (pathname.startsWith('/admin/diagnostics')) return 'System / Diagnostics';
    return 'Admin Panel';
  })();

  const handleLogout = async () => {
    try {
      await signOut();
    } catch {
      navigate({ to: '/admin/login', replace: true });
    }
  };

  return (
    <div className="flex h-screen bg-primary text-main overflow-hidden">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[105] lg:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-[110] lg:relative lg:z-auto w-[272px] flex flex-col border-r border-white/[0.06] bg-[#0E131D] transition-transform duration-200 ease-out select-none shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-white/[0.06] shrink-0">
          <Link to="/admin" onClick={closeMobile} className="flex items-center gap-2.5 min-w-0">
            <BrandLogo lockup="symbol" theme="dark" size={28} priority />
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-slate-100 tracking-tight leading-none truncate">
                {site?.siteName || 'MyScreener'}
              </div>
              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-[#24C4E8]/90">
                <ShieldCheck size={10} />
                <span>Admin Panel</span>
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={closeMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]"
            aria-label="Close admin menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto px-3.5 py-5 space-y-6">
          <div className="space-y-1">
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Business
            </div>
            <Link to="/admin" onClick={closeMobile} className={navLinkClass(isActive('/admin', true))}>
              <LayoutDashboard size={16} />
              <span>Dashboard</span>
            </Link>
            <Link to="/admin/users" onClick={closeMobile} className={navLinkClass(isActive('/admin/users'))}>
              <Users size={16} />
              <span>Users</span>
            </Link>
            <Link to="/admin/payments" onClick={closeMobile} className={navLinkClass(isActive('/admin/payments'))}>
              <ReceiptText size={16} />
              <span>Payments</span>
            </Link>
            <Link to="/admin/plans" onClick={closeMobile} className={navLinkClass(isActive('/admin/plans'))}>
              <CreditCard size={16} />
              <span>Pricing Plans</span>
            </Link>
          </div>

          <div className="space-y-1 pt-2 border-t border-white/[0.05]">
            <div className="px-3 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Website
            </div>
            <button
              type="button"
              onClick={() => setPagesOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-[13.5px] font-medium text-slate-200 hover:bg-white/[0.04] outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-[#24C4E8]/40 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <FileText size={16} className="text-slate-400" />
                <span>Landing Page</span>
              </span>
              {pagesOpen ? <ChevronDown size={14} className="text-slate-500" /> : <ChevronRight size={14} className="text-slate-500" />}
            </button>

            {pagesOpen && (
              <div className="space-y-0.5 pt-0.5">
                <Link to="/admin/pages/site" onClick={closeMobile} className={subLinkClass(isActive('/admin/pages/site'))}>
                  <Globe size={14} />
                  <span>General & Logo</span>
                </Link>
                <Link to="/admin/pages/hero" onClick={closeMobile} className={subLinkClass(isActive('/admin/pages/hero'))}>
                  <Sparkles size={14} />
                  <span>Home Hero</span>
                </Link>
                <Link to="/admin/pages/steps" onClick={closeMobile} className={subLinkClass(isActive('/admin/pages/steps'))}>
                  <ListOrdered size={14} />
                  <span>How It Works</span>
                </Link>
                <Link to="/admin/pages/reviews" onClick={closeMobile} className={subLinkClass(isActive('/admin/pages/reviews'))}>
                  <MessageSquareQuote size={14} />
                  <span>Reviews</span>
                </Link>
              </div>
            )}
          </div>

          <div className="space-y-1 pt-2 border-t border-white/[0.05]">
            <button
              type="button"
              onClick={() => setSystemOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-[13.5px] font-medium text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-[#24C4E8]/40 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Wrench size={15} />
                <span>System</span>
              </span>
              {systemOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {systemOpen && (
              <div className="space-y-0.5 pt-0.5">
                <Link to="/admin/deliveries" onClick={closeMobile} className={subLinkClass(isActive('/admin/deliveries'))}>
                  <Send size={14} />
                  <span>Alert Deliveries</span>
                </Link>
                <Link to="/admin/diagnostics" onClick={closeMobile} className={subLinkClass(isActive('/admin/diagnostics'))}>
                  <CheckCircle2 size={14} />
                  <span>Diagnostics</span>
                </Link>
              </div>
            )}
          </div>
        </nav>

        <div className="p-3.5 border-t border-white/[0.06] space-y-2 shrink-0 bg-[#0B0F17]/60">
          <Link
            to="/screener"
            onClick={closeMobile}
            className="w-full h-10 flex items-center justify-center gap-2 px-3 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-[13px] font-medium text-slate-200 transition-colors"
          >
            <TrendingUp size={15} className="text-[#24C4E8]" />
            <span>Open Trader Screener</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-lg text-[13px] font-medium text-slate-400 hover:text-ask hover:bg-ask/10 transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 flex items-center justify-between px-6 lg:px-8 border-b border-white/[0.06] bg-[#0E131D]/80 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/[0.05] text-slate-400 hover:text-slate-100"
              aria-label="Open admin menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="text-[15px] font-semibold text-slate-100 tracking-tight truncate">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-[13px] font-medium text-slate-300 hover:text-slate-100 transition-colors"
            >
              <Globe size={14} className="text-slate-400" />
              <span>Open Website</span>
            </Link>
            <LanguageSwitcher variant="compact" />
            <div className="flex items-center gap-2.5 pl-3 border-l border-white/[0.07]">
              <div className="w-8 h-8 rounded-full bg-[#168FD6]/15 border border-[#24C4E8]/25 flex items-center justify-center text-xs font-semibold text-[#24C4E8]">
                {(user?.name || user?.email || 'A').charAt(0).toUpperCase()}
              </div>
              <div className="hidden md:block leading-tight">
                <div className="text-[13px] font-medium text-slate-100 truncate max-w-[140px]">
                  {user?.name || 'Admin'}
                </div>
                <div className="text-[10px] text-slate-400 font-mono tracking-wide">ADMINISTRATOR</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-primary px-6 py-6 lg:px-8 lg:py-7">
          <div key={pathname} className="max-w-7xl mx-auto w-full animate-admin-page">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
