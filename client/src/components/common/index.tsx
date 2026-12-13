import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Inbox } from 'lucide-react';
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter';
import { Card, Skeleton } from '@/components/ui/card';
import { cn, scoreColor } from '@/lib/utils';

export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
      {children}
    </motion.div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const v = useAnimatedCounter(value);
  return <>{v}{suffix}</>;
}

export function StatCard({ label, value, suffix, icon, delay = 0 }: { label: string; value: number; suffix?: string; icon: ReactNode; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.4 }} whileHover={{ y: -4 }}>
      <Card className="flex items-center gap-4">
        <div className="grid h-12 w-12 place-items-center rounded-md bg-gradient-to-br from-primary/25 to-accent/25 text-primary">{icon}</div>
        <div>
          <p className="text-2xl font-extrabold"><AnimatedNumber value={value} suffix={suffix} /></p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </Card>
    </motion.div>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-14 text-center">
      <div className="mb-3 grid h-14 w-14 animate-float place-items-center rounded-full bg-muted text-muted-foreground">{icon ?? <Inbox />}</div>
      <p className="font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ProgressRing({ value, size = 140, stroke = 12, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const shown = useAnimatedCounter(value);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="hsl(var(--muted))" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          stroke={scoreColor(value)} strokeDasharray={c}
          initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value / 100) }} transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-extrabold">{shown}%</p>
        {label && <p className="text-[11px] text-muted-foreground">{label}</p>}
      </div>
    </div>
  );
}

export function CardSkeletons({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-4', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="space-y-3"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-4 w-3/4" /></Card>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Card key={i} className="space-y-2"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-4 w-2/3" /></Card>
      ))}
    </div>
  );
}
