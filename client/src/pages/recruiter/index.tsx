import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Funnel, FunnelChart, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Briefcase, Users, Search, Trash2 } from 'lucide-react';
import { jobsApi, recruiterApi } from '@/api/endpoints';
import { errMsg } from '@/api/client';
import { Badge, Card, CardTitle, Progress } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { CardSkeletons, EmptyState, ListSkeleton, PageHeader, StatCard } from '@/components/common';
import { PALETTE, chartTip } from '@/pages/candidate/Analytics';
import { STATUS_TONE } from '@/pages/candidate/Applications';
import { scoreColor } from '@/lib/utils';
import type { ApplicationStatus } from '@/lib/types';

const axis = { stroke: 'hsl(var(--muted-foreground))', fontSize: 12 };

export function RecruiterDashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['recruiter-analytics'], queryFn: recruiterApi.analytics });
  if (isLoading || !data) return <><PageHeader title="Recruiter dashboard" /><CardSkeletons /></>;
  return (
    <>
      <PageHeader title="Recruiter dashboard" subtitle="Job performance, candidate pipeline and hiring funnel" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard label="Active jobs" value={data.totals.jobs} icon={<Briefcase />} />
        <StatCard label="Total applications" value={data.totals.applications} icon={<Users />} delay={0.08} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle className="mb-3">Job performance</CardTitle>
          {data.jobPerformance.length ? <div className="h-64"><ResponsiveContainer><BarChart data={data.jobPerformance}>
            <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" /><XAxis dataKey="job" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...chartTip} /><Legend />
            <Bar dataKey="applications" fill={PALETTE[0]} radius={[6, 6, 0, 0]} /><Bar dataKey="avgMatch" name="avg match %" fill={PALETTE[1]} radius={[6, 6, 0, 0]} />
          </BarChart></ResponsiveContainer></div> : <EmptyState title="No jobs yet" />}
        </Card>
        <Card>
          <CardTitle className="mb-3">Hiring funnel</CardTitle>
          {data.funnel[0]?.count ? <div className="h-64"><ResponsiveContainer><FunnelChart>
            <Tooltip {...chartTip} />
            <Funnel dataKey="count" nameKey="stage" data={data.funnel.map((d, i) => ({ ...d, fill: PALETTE[i % PALETTE.length] }))} isAnimationActive><LabelList position="right" fill="hsl(var(--foreground))" stroke="none" dataKey="stage" fontSize={12} /></Funnel>
          </FunnelChart></ResponsiveContainer></div> : <EmptyState title="No applications yet" />}
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle className="mb-3">Candidate pipeline</CardTitle>
          {data.pipeline.length ? <div className="h-56"><ResponsiveContainer><BarChart data={data.pipeline} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid horizontal={false} stroke="hsl(var(--border))" /><XAxis type="number" allowDecimals={false} {...axis} /><YAxis type="category" dataKey="status" width={90} {...axis} /><Tooltip {...chartTip} />
            <Bar dataKey="count" radius={[0, 6, 6, 0]}>{data.pipeline.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}</Bar>
          </BarChart></ResponsiveContainer></div> : <EmptyState title="Pipeline is empty" />}
        </Card>
      </div>
    </>
  );
}

export function PostJob() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [f, setF] = useState({ title: '', description: '', location: '', jobType: 'full-time', skills: '', salaryMin: '', salaryMax: '', currency: 'USD', experienceMin: '0', experienceMax: '3' });
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const m = useMutation({
    mutationFn: () => jobsApi.create({
      title: f.title, description: f.description, location: f.location, jobType: f.jobType,
      skills: f.skills.split(',').map((s) => s.trim()).filter(Boolean),
      salary: f.salaryMax ? { min: Number(f.salaryMin) || 0, max: Number(f.salaryMax), currency: f.currency } : undefined,
      experienceMin: Number(f.experienceMin), experienceMax: Number(f.experienceMax),
    }),
    onSuccess: () => { toast.success('Job posted. Matching candidates were notified.'); qc.invalidateQueries({ queryKey: ['my-jobs'] }); navigate('/app/my-jobs'); },
    onError: (e) => toast.error(errMsg(e)),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); m.mutate(); };
  return (
    <>
      <PageHeader title="Post a job" subtitle="Matching candidates get notified instantly" />
      <form onSubmit={submit}><Card className="max-w-3xl space-y-4">
        <Field label="Title"><Input required value={f.title} onChange={set('title')} /></Field>
        <Field label="Description (min 20 characters)"><Textarea required minLength={20} className="min-h-[160px]" value={f.description} onChange={set('description')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location"><Input required value={f.location} onChange={set('location')} /></Field>
          <Field label="Type"><Select value={f.jobType} onChange={set('jobType')}>{['full-time', 'part-time', 'contract', 'internship', 'remote'].map((t) => <option key={t}>{t}</option>)}</Select></Field>
        </div>
        <Field label="Required skills (comma separated)"><Input required placeholder="react, node.js, mongodb" value={f.skills} onChange={set('skills')} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Salary min"><Input type="number" min={0} value={f.salaryMin} onChange={set('salaryMin')} /></Field>
          <Field label="Salary max"><Input type="number" min={0} value={f.salaryMax} onChange={set('salaryMax')} /></Field>
          <Field label="Currency"><Select value={f.currency} onChange={set('currency')}>{['USD', 'INR', 'EUR', 'GBP'].map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Experience min (yrs)"><Input type="number" min={0} value={f.experienceMin} onChange={set('experienceMin')} /></Field>
          <Field label="Experience max (yrs)"><Input type="number" min={0} value={f.experienceMax} onChange={set('experienceMax')} /></Field>
        </div>
        <Button disabled={m.isPending}>{m.isPending ? 'Publishing…' : 'Publish job'}</Button>
      </Card></form>
    </>
  );
}

function Applicants({ jobId }: { jobId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['applicants', jobId], queryFn: () => jobsApi.applicants(jobId) });
  const [schedule, setSchedule] = useState<{ id: string; at: string; link: string } | null>(null);
  const m = useMutation({
    mutationFn: (v: { id: string; status: Exclude<ApplicationStatus, 'applied'>; interviewSchedule?: { at: string; link?: string } }) => jobsApi.setStatus(v.id, { status: v.status, interviewSchedule: v.interviewSchedule }),
    onSuccess: () => { toast.success('Application updated, candidate notified'); setSchedule(null); qc.invalidateQueries({ queryKey: ['applicants', jobId] }); qc.invalidateQueries({ queryKey: ['recruiter-analytics'] }); },
    onError: (e) => toast.error(errMsg(e)),
  });
  if (isLoading) return <ListSkeleton rows={2} />;
  if (!data?.length) return <EmptyState title="No applicants yet" />;
  return (
    <div className="space-y-3">
      {data.map((a) => (
        <div key={a._id} className="rounded-md border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-semibold">{a.candidateId?.userId?.name}</p><p className="text-xs text-muted-foreground">{a.candidateId?.userId?.email} · {a.candidateId?.totalExperienceYears} yrs · ATS {a.candidateId?.resume?.atsScore ?? 0}%</p></div>
            <div className="flex items-center gap-2"><span className="text-sm font-bold" style={{ color: scoreColor(a.matchScore) }}>{a.matchScore}% match</span><Badge tone={STATUS_TONE[a.status]} className="capitalize">{a.status}</Badge></div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">{a.candidateId?.skills.slice(0, 8).map((s) => <Badge key={s} tone="muted">{s}</Badge>)}</div>
          {a.coverLetter && <p className="mt-2 text-xs text-muted-foreground">“{a.coverLetter}”</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => m.mutate({ id: a._id, status: 'reviewing' })}>Reviewing</Button>
            <Button size="sm" variant="outline" onClick={() => m.mutate({ id: a._id, status: 'shortlisted' })}>Shortlist</Button>
            <Button size="sm" variant="outline" onClick={() => setSchedule({ id: a._id, at: '', link: '' })}>Schedule interview</Button>
            <Button size="sm" onClick={() => m.mutate({ id: a._id, status: 'accepted' })}>Accept</Button>
            <Button size="sm" variant="destructive" onClick={() => m.mutate({ id: a._id, status: 'rejected' })}>Reject</Button>
          </div>
          {schedule?.id === a._id && (
            <div className="mt-3 grid gap-2 rounded-md bg-muted/50 p-3 sm:grid-cols-[1fr_1fr_auto]">
              <Input type="datetime-local" value={schedule.at} onChange={(e) => setSchedule({ ...schedule, at: e.target.value })} />
              <Input placeholder="Meeting link (optional)" value={schedule.link} onChange={(e) => setSchedule({ ...schedule, link: e.target.value })} />
              <Button size="sm" disabled={!schedule.at} onClick={() => m.mutate({ id: a._id, status: 'interview', interviewSchedule: { at: new Date(schedule.at).toISOString(), link: schedule.link || undefined } })}>Confirm</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function MyJobs() {
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ['my-jobs'], queryFn: jobsApi.recruiterJobs });
  const del = useMutation({ mutationFn: jobsApi.remove, onSuccess: () => { toast.success('Job deleted'); qc.invalidateQueries({ queryKey: ['my-jobs'] }); }, onError: (e) => toast.error(errMsg(e)) });
  const toggle = useMutation({ mutationFn: (j: { id: string; status: 'open' | 'closed'; body: unknown }) => jobsApi.update(j.id, j.body), onSuccess: () => qc.invalidateQueries({ queryKey: ['my-jobs'] }), onError: (e) => toast.error(errMsg(e)) });

  return (
    <>
      <PageHeader title="My jobs" subtitle="Manage postings and applications" />
      {isLoading ? <ListSkeleton /> : !data?.length ? <EmptyState title="No jobs posted" description="Post your first job to start receiving applicants." /> : (
        <div className="space-y-3">
          {data.map((j) => (
            <motion.div key={j._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><h3 className="font-bold">{j.title}</h3><p className="text-xs text-muted-foreground">{j.location} · {j.applicants ?? 0} applicant(s)</p></div>
                  <div className="flex items-center gap-2">
                    <Badge tone={j.status === 'open' ? 'success' : 'muted'}>{j.status}</Badge>
                    <Button size="sm" variant="outline" onClick={() => setOpen(open === j._id ? null : j._id)}>{open === j._id ? 'Hide' : 'Applicants'}</Button>
                    <Button size="sm" variant="ghost" onClick={() => toggle.mutate({ id: j._id, status: j.status, body: { title: j.title, description: j.description, location: j.location, skills: j.skills, jobType: j.jobType, experienceMin: j.experienceMin, experienceMax: j.experienceMax, salary: j.salary, status: j.status === 'open' ? 'closed' : 'open' } })}>{j.status === 'open' ? 'Close' : 'Reopen'}</Button>
                    <Button size="icon" variant="ghost" aria-label="Delete job" onClick={() => confirm('Delete this job and its applications?') && del.mutate(j._id)}><Trash2 size={16} className="text-destructive" /></Button>
                  </div>
                </div>
                {open === j._id && <div className="mt-4"><Applicants jobId={j._id} /></div>}
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </>
  );
}

export function CandidateSearch() {
  const [query, setQuery] = useState('');
  const m = useMutation({ mutationFn: recruiterApi.search, onError: (e) => toast.error(errMsg(e)) });
  return (
    <>
      <PageHeader title="AI candidate search" subtitle='Describe who you need, e.g. "Java Developer with Spring Boot and AWS, 3+ years"' />
      <Card className="mb-6"><form className="flex flex-col gap-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (query.trim().length >= 3) m.mutate(query.trim()); }}>
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-3 text-muted-foreground" /><Input className="pl-9" placeholder="Java Developer with Spring Boot and AWS" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <Button disabled={m.isPending} className="sm:w-40">{m.isPending ? 'Ranking…' : 'Rank candidates'}</Button>
      </form></Card>

      {m.isPending && <ListSkeleton />}
      {m.data && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground">Detected:</span>{m.data.criteria.skills.map((s) => <Badge key={s}>{s}</Badge>)}{m.data.criteria.minExperience > 0 && <Badge tone="accent">{m.data.criteria.minExperience}+ yrs</Badge>}</div>
          {!m.data.results.length ? <EmptyState title="No matching candidates" description="Try fewer or broader skills." /> : (
            <div className="space-y-3">
              {m.data.results.map((c, i) => (
                <motion.div key={c.candidateId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Card>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-muted text-sm font-bold">{i + 1}</span>
                        <div><h3 className="font-bold">{c.name}</h3><p className="text-xs text-muted-foreground">{c.headline ?? c.email} · {c.totalExperienceYears} yrs</p></div>
                      </div>
                      <div className="text-right"><p className="text-2xl font-extrabold" style={{ color: scoreColor(c.matchPercentage) }}>{c.matchPercentage}%</p><p className="text-[11px] text-muted-foreground">match</p></div>
                    </div>
                    <Progress className="mt-3" value={c.matchPercentage} />
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      {(['skills', 'experience', 'ats', 'interview'] as const).map((k) => <div key={k}><p className="capitalize text-muted-foreground">{k}</p><p className="font-semibold">{c.breakdown[k]}%</p></div>)}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">{c.skills.map((s) => <Badge key={s} tone={c.matchedSkills.includes(s) ? 'success' : 'muted'}>{s}</Badge>)}</div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
