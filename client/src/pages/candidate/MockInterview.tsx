import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { Timer, ChevronRight, Trophy } from 'lucide-react';
import { interviewApi } from '@/api/endpoints';
import { errMsg } from '@/api/client';
import { Badge, Card, CardTitle, Progress } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/input';
import { PageHeader, ProgressRing } from '@/components/common';
import { cn } from '@/lib/utils';
import type { Interview } from '@/lib/types';

const TYPES = ['technical', 'behavioral', 'hr'] as const;
const SECONDS_PER_QUESTION = 180;

export default function MockInterview() {
  const qc = useQueryClient();
  const [role, setRole] = useState('');
  const [types, setTypes] = useState<string[]>([...TYPES]);
  const [count, setCount] = useState(6);

  const [interview, setInterview] = useState<Interview | null>(null);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [left, setLeft] = useState(SECONDS_PER_QUESTION);
  const [fb, setFb] = useState<{ score: number; feedback: string } | null>(null);
  const [final, setFinal] = useState<Interview | null>(null);
  const submitted = useRef(false);

  const start = useMutation({
    mutationFn: () => interviewApi.start({ role, types, count }),
    onSuccess: (i) => { setInterview(i); setIdx(0); setAnswer(''); setFb(null); setLeft(SECONDS_PER_QUESTION); submitted.current = false; },
    onError: (e) => toast.error(errMsg(e)),
  });
  const submit = useMutation({
    mutationFn: () => interviewApi.answer(interview!._id, { questionIndex: idx, answer, timeSpentSec: SECONDS_PER_QUESTION - left }),
    onSuccess: (r) => { setFb(r); submitted.current = true; },
    onError: (e) => toast.error(errMsg(e)),
  });
  const complete = useMutation({
    mutationFn: () => interviewApi.complete(interview!._id),
    onSuccess: (i) => { setFinal(i); setInterview(null); qc.invalidateQueries({ queryKey: ['candidate-dashboard'] }); },
    onError: (e) => toast.error(errMsg(e)),
  });

  // Countdown per question; auto-submit when time runs out.
  useEffect(() => {
    if (!interview || fb) return;
    if (left <= 0) { if (!submit.isPending) submit.mutate(); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, interview, fb]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    if (!interview) return;
    if (idx + 1 >= interview.questions.length) return complete.mutate();
    setIdx(idx + 1); setAnswer(''); setFb(null); setLeft(SECONDS_PER_QUESTION); submitted.current = false;
  };

  if (final) {
    return (
      <>
        <PageHeader title="Interview complete 🎉" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="flex flex-col items-center gap-3"><Trophy className="text-warning" /><ProgressRing value={final.score} label="Overall score" /></Card>
          <Card className="lg:col-span-2"><CardTitle className="mb-2">AI feedback</CardTitle><p className="text-sm leading-relaxed">{final.feedback}</p></Card>
        </div>
        <div className="mt-6 space-y-3">
          {final.questions.map((q, i) => (
            <Card key={i}>
              <div className="flex items-center justify-between gap-2"><Badge tone="accent" className="capitalize">{q.type}</Badge><span className="text-sm font-bold">{q.score ?? 0}/10</span></div>
              <p className="mt-2 font-medium">{q.text}</p>
              {q.feedback && <p className="mt-1 text-sm text-muted-foreground">{q.feedback}</p>}
            </Card>
          ))}
        </div>
        <Button className="mt-6" onClick={() => setFinal(null)}>Start another interview</Button>
      </>
    );
  }

  if (!interview) {
    return (
      <>
        <PageHeader title="AI Mock Interview" subtitle="Questions are tailored to your skills and target role" />
        <Card className="max-w-2xl space-y-5">
          <Field label="Target job role"><Input placeholder="Full Stack Developer" value={role} onChange={(e) => setRole(e.target.value)} /></Field>
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">Question types</p>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button key={t} type="button" onClick={() => setTypes((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]))}
                  className={cn('rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition', types.includes(t) ? 'border-primary bg-primary/20' : 'text-muted-foreground')}>{t}</button>
              ))}
            </div>
          </div>
          <Field label={`Number of questions: ${count}`}><input type="range" min={3} max={15} value={count} onChange={(e) => setCount(+e.target.value)} className="w-full accent-[hsl(var(--primary))]" /></Field>
          <Button disabled={start.isPending || role.trim().length < 2 || !types.length} onClick={() => start.mutate()}>{start.isPending ? 'Generating questions…' : 'Start interview'}</Button>
        </Card>
      </>
    );
  }

  const q = interview.questions[idx];
  const progress = ((idx + (fb ? 1 : 0)) / interview.questions.length) * 100;
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <>
      <PageHeader title={`Mock interview · ${interview.targetRole}`} action={<Badge tone={left < 30 ? 'danger' : 'muted'} className="gap-1 text-sm"><Timer size={14} />{mm}:{ss}</Badge>} />
      <Card className="mb-4">
        <div className="mb-2 flex justify-between text-xs text-muted-foreground"><span>Question {idx + 1} of {interview.questions.length}</span><span>{Math.round(progress)}%</span></div>
        <Progress value={progress} />
      </Card>
      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}>
          <Card className="space-y-4">
            <Badge tone="accent" className="capitalize">{q.type}</Badge>
            <h2 className="text-xl font-bold leading-snug">{q.text}</h2>
            <Textarea className="min-h-[180px]" placeholder="Type your answer…" disabled={!!fb} value={answer} onChange={(e) => setAnswer(e.target.value)} />
            {fb ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-md border border-primary/30 bg-primary/10 p-4">
                <p className="text-sm font-semibold">AI feedback · {fb.score}/10</p>
                <p className="mt-1 text-sm">{fb.feedback}</p>
              </motion.div>
            ) : null}
            <div className="flex justify-end gap-2">
              {!fb ? <Button disabled={submit.isPending || !answer.trim()} onClick={() => submit.mutate()}>{submit.isPending ? 'Evaluating…' : 'Submit answer'}</Button>
                : <Button disabled={complete.isPending} onClick={next}>{idx + 1 >= interview.questions.length ? (complete.isPending ? 'Scoring…' : 'Finish') : 'Next question'} <ChevronRight size={16} /></Button>}
            </div>
          </Card>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
