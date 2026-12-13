import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { BarChart3, FileText, Mic, Route, Search, Sparkles, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

const FEATURES = [
  { icon: FileText, title: 'ATS Resume Analyzer', text: 'Upload a PDF and get an ATS score, missing skills and concrete fixes.' },
  { icon: Route, title: 'Career Roadmaps', text: 'Beginner → Advanced learning paths for any role, as an interactive timeline.' },
  { icon: Mic, title: 'AI Mock Interviews', text: 'Technical, behavioral and HR questions with timers, feedback and scoring.' },
  { icon: Search, title: 'Smart Candidate Search', text: 'Recruiters describe a role in plain English and get ranked matches.' },
  { icon: Zap, title: 'Real-time Updates', text: 'Instant alerts for job matches, interviews and application decisions.' },
  { icon: BarChart3, title: 'Analytics', text: 'Funnels, trends and skill growth for candidates, recruiters and admins.' },
];

export default function Landing() {
  const { t } = useTranslation();
  return (
    <div className="gradient-bg relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute left-1/4 top-24 h-72 w-72 animate-float rounded-full bg-primary/25 blur-3xl" />
      <div className="pointer-events-none absolute right-10 top-60 h-80 w-80 animate-float-slow rounded-full bg-accent/20 blur-3xl" />
      <header className="relative mx-auto flex max-w-6xl items-center justify-between p-6">
        <div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-white"><Sparkles size={18} /></div><span className="text-lg font-extrabold">Talent<span className="gradient-text">AI</span></span></div>
        <div className="flex gap-2"><Button variant="ghost" asChild><Link to="/login">Log in</Link></Button><Button asChild><Link to="/signup">Sign up</Link></Button></div>
      </header>
      <section className="relative mx-auto max-w-4xl px-6 pb-16 pt-16 text-center">
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-4xl font-extrabold tracking-tight md:text-6xl">{t('landing.title')}</motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">{t('landing.subtitle')}</motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-8"><Button size="lg" asChild><Link to="/signup">{t('landing.cta')}</Link></Button></motion.div>
      </section>
      <section className="relative mx-auto grid max-w-6xl gap-5 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <motion.div key={f.title} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} whileHover={{ y: -6 }} className="glass p-6">
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-md bg-gradient-to-br from-primary/30 to-accent/30 text-primary"><f.icon size={20} /></div>
            <h3 className="font-bold">{f.title}</h3><p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </motion.div>
        ))}
      </section>
    </div>
  );
}
