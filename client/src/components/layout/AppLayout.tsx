import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  BarChart3, Bell, Briefcase, FileText, LayoutDashboard, LogOut, Menu, Mic, Moon, Route as RouteIcon, Search, Sparkles,
  Sun, User as UserIcon, Users, PlusCircle, ClipboardList, X, Languages,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store';
import { clearSession } from '@/store/authSlice';
import { toggleTheme } from '@/store/uiSlice';
import { authApi, notificationApi } from '@/api/endpoints';
import { setAccessToken } from '@/api/client';
import { LANGUAGES } from '@/i18n';
import { Badge } from '@/components/ui/card';
import { cn, timeAgo } from '@/lib/utils';
import type { Role } from '@/lib/types';

const NAV: Record<Role, { to: string; key: string; icon: typeof Bell }[]> = {
  candidate: [
    { to: '/app', key: 'dashboard', icon: LayoutDashboard },
    { to: '/app/resume', key: 'resume', icon: FileText },
    { to: '/app/roadmap', key: 'roadmap', icon: RouteIcon },
    { to: '/app/interview', key: 'interview', icon: Mic },
    { to: '/app/jobs', key: 'jobs', icon: Briefcase },
    { to: '/app/applications', key: 'applications', icon: ClipboardList },
    { to: '/app/analytics', key: 'analytics', icon: BarChart3 },
    { to: '/app/profile', key: 'profile', icon: UserIcon },
  ],
  recruiter: [
    { to: '/app', key: 'dashboard', icon: LayoutDashboard },
    { to: '/app/post-job', key: 'postJob', icon: PlusCircle },
    { to: '/app/my-jobs', key: 'myJobs', icon: Briefcase },
    { to: '/app/search', key: 'search', icon: Search },
  ],
  admin: [
    { to: '/app', key: 'dashboard', icon: LayoutDashboard },
    { to: '/app/users', key: 'users', icon: Users },
    { to: '/app/admin-jobs', key: 'allJobs', icon: Briefcase },
  ],
};

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: notificationApi.list, refetchInterval: 60000 });
  const unread = data?.unread ?? 0;

  return (
    <div className="relative">
      <button aria-label="Notifications" onClick={() => setOpen((o) => !o)} className="relative grid h-9 w-9 place-items-center rounded-md hover:bg-muted">
        <Bell size={18} />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="glass absolute right-0 z-50 mt-2 w-80 max-w-[90vw] bg-card/95 p-2">
            <div className="flex items-center justify-between px-2 py-1">
              <p className="text-sm font-semibold">Notifications</p>
              <button className="text-xs text-primary" onClick={async () => { await notificationApi.readAll(); qc.invalidateQueries({ queryKey: ['notifications'] }); }}>Mark all read</button>
            </div>
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {!data?.items.length && <p className="p-4 text-center text-sm text-muted-foreground">You're all caught up</p>}
              {data?.items.map((n) => (
                <button key={n._id} onClick={async () => { await notificationApi.read(n._id); qc.invalidateQueries({ queryKey: ['notifications'] }); }}
                  className={cn('w-full rounded-md p-2 text-left text-sm hover:bg-muted', !n.read && 'bg-primary/10')}>
                  <p className="font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.message}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{timeAgo(n.createdAt)}</p>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AppLayout() {
  const { t, i18n } = useTranslation();
  const user = useAppSelector((s) => s.auth.user)!;
  const theme = useAppSelector((s) => s.ui.theme);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobile, setMobile] = useState(false);

  const logout = async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    setAccessToken(null);
    dispatch(clearSession());
    navigate('/login');
  };

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-4">
      <div className="mb-6 flex items-center gap-2 px-2">
        <div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-white"><Sparkles size={18} /></div>
        <span className="text-lg font-extrabold">Talent<span className="gradient-text">AI</span></span>
      </div>
      {NAV[user.role].map(({ to, key, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === '/app'} onClick={() => setMobile(false)}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground', isActive && 'bg-gradient-to-r from-primary/20 to-accent/10 text-foreground')}>
          <Icon size={18} /> {t(`nav.${key}`)}
        </NavLink>
      ))}
      <button onClick={logout} className="mt-auto flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
        <LogOut size={18} /> {t('nav.logout')}
      </button>
    </nav>
  );

  return (
    <div className="gradient-bg min-h-screen">
      <div className="pointer-events-none fixed -left-20 top-40 h-72 w-72 animate-float-slow rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none fixed -right-20 bottom-10 h-72 w-72 animate-float rounded-full bg-accent/10 blur-3xl" />

      <aside className="glass fixed inset-y-0 left-0 z-30 hidden w-64 rounded-none border-y-0 border-l-0 lg:block">{sidebar}</aside>
      <AnimatePresence>
        {mobile && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside className="fixed inset-y-0 left-0 z-50 w-64 bg-card lg:hidden" initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }} transition={{ type: 'spring', damping: 28, stiffness: 260 }}>
              <button className="absolute right-3 top-3" onClick={() => setMobile(false)} aria-label="Close menu"><X size={18} /></button>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="glass sticky top-0 z-20 flex h-16 items-center gap-3 rounded-none border-x-0 border-t-0 px-4 md:px-8">
          <button className="lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="flex-1" />
          <div className="flex items-center gap-1">
            <div className="flex items-center gap-1 rounded-md px-1 hover:bg-muted">
              <Languages size={16} className="ml-1 text-muted-foreground" />
              <select aria-label="Language" value={i18n.resolvedLanguage} onChange={(e) => i18n.changeLanguage(e.target.value)} className="h-9 cursor-pointer bg-transparent text-xs outline-none [&>option]:bg-card">
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
            <button aria-label="Toggle theme" onClick={() => dispatch(toggleTheme())} className="grid h-9 w-9 place-items-center rounded-md hover:bg-muted">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <NotificationBell />
            <div className="ml-2 hidden items-center gap-2 sm:flex">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">{user.name[0]?.toUpperCase()}</div>
              <div className="leading-tight">
                <p className="text-sm font-semibold">{user.name}</p>
                <Badge tone="muted" className="capitalize">{user.role}</Badge>
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 md:p-8">
          <AnimatePresence mode="wait"><motion.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}><Outlet /></motion.div></AnimatePresence>
        </main>
      </div>
    </div>
  );
}
