import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="gradient-bg relative grid min-h-screen place-items-center overflow-hidden p-4">
      <div className="pointer-events-none absolute left-10 top-20 h-64 w-64 animate-float rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 right-10 h-72 w-72 animate-float-slow rounded-full bg-accent/20 blur-3xl" />
      <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4 }} className="glass relative w-full max-w-md p-8">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-white"><Sparkles size={18} /></div>
          <span className="text-lg font-extrabold">Talent<span className="gradient-text">AI</span></span>
        </Link>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {subtitle && <p className="mb-6 mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        {children}
      </motion.div>
    </div>
  );
}
