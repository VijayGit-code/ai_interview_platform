import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { Sparkles, Clock } from 'lucide-react';
import { candidateApi } from '@/api/endpoints';
import { errMsg } from '@/api/client';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState, PageHeader } from '@/components/common';
import { cn } from '@/lib/utils';
import type { RoadmapStage } from '@/lib/types';

const TONE = { Beginner: 'success', Intermediate: 'warning', Advanced: 'danger' } as const;
const SUGGESTIONS = ['Full Stack Developer', 'Java Developer', 'Data Scientist', 'DevOps Engineer'];

function Timeline({ stages }: { stages: RoadmapStage[] }) {
  const [open, setOpen] = useState<string | null>(stages[0]?.level ?? null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const toggle = (k: string) => setDone((p) => { const n = new Set(p); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const total = stages.reduce((s, x) => s + x.topics.length, 0);

  return (
    <div>
      <p className="mb-4 text-sm text-muted-foreground">{done.size}/{total} topics completed — click a topic to mark it done</p>
      <ol className="relative ml-4 space-y-6 border-l-2 border-primary/30 pl-8">
        {stages.map((s, i) => {
          const isOpen = open === s.level;
          return (
            <motion.li key={s.level} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }} className="relative">
              <span className="absolute -left-[46px] grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white shadow-lg shadow-primary/30">{i + 1}</span>
              <Card className="cursor-pointer" onClick={() => setOpen(isOpen ? null : s.level)}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3"><h3 className="text-lg font-bold">{s.level}</h3><Badge tone={TONE[s.level]}>{s.topics.length} topics</Badge></div>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock size={14} />~{s.durationWeeks} weeks</span>
                </div>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {s.topics.map((t) => {
                          const k = `${s.level}:${t.name}`;
                          return (
                            <button key={k} onClick={(e) => { e.stopPropagation(); toggle(k); }} className={cn('rounded-md border p-3 text-left transition hover:border-primary', done.has(k) && 'border-success/60 bg-success/10')}>
                              <p className={cn('font-semibold', done.has(k) && 'line-through opacity-70')}>{done.has(k) ? '✓ ' : ''}{t.name}</p>
                              <p className="mt-1 text-xs text-muted-foreground">{t.description}</p>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

export default function Roadmap() {
  const [role, setRole] = useState('');
  const [current, setCurrent] = useState<{ role: string; stages: RoadmapStage[] } | null>(null);
  const history = useQuery({ queryKey: ['roadmaps'], queryFn: candidateApi.roadmaps });
  const m = useMutation({
    mutationFn: (r: string) => candidateApi.roadmap(r),
    onSuccess: (d) => { setCurrent(d); history.refetch(); },
    onError: (e) => toast.error(errMsg(e)),
  });

  return (
    <>
      <PageHeader title="AI Career Roadmap" subtitle="Tell us your dream role and get a step-by-step learning path" />
      <Card className="mb-6 space-y-3">
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (role.trim().length >= 2) m.mutate(role.trim()); }}>
          <Input placeholder="e.g. Full Stack Developer" value={role} onChange={(e) => setRole(e.target.value)} />
          <Button disabled={m.isPending} className="sm:w-48"><Sparkles size={16} />{m.isPending ? 'Generating…' : 'Generate roadmap'}</Button>
        </form>
        <div className="flex flex-wrap gap-2">{SUGGESTIONS.map((s) => <button key={s} onClick={() => setRole(s)} className="rounded-full bg-muted px-3 py-1 text-xs hover:bg-primary/20">{s}</button>)}</div>
      </Card>

      {current ? (
        <><h2 className="mb-4 text-xl font-bold">Roadmap: <span className="gradient-text">{current.role}</span></h2><Timeline key={current.role + current.stages.length} stages={current.stages} /></>
      ) : (
        <EmptyState title="No roadmap selected" description="Generate a new one above or open a previous roadmap below." />
      )}

      {!!history.data?.length && (
        <div className="mt-8">
          <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Previous roadmaps</h3>
          <div className="flex flex-wrap gap-2">{history.data.map((h, i) => <Button key={i} variant="outline" size="sm" onClick={() => setCurrent({ role: h.role, stages: h.stages })}>{h.role}</Button>)}</div>
        </div>
      )}
    </>
  );
}
