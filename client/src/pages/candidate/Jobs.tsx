import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Bookmark, BookmarkCheck, MapPin, Search, Wallet } from 'lucide-react';
import { jobsApi } from '@/api/endpoints';
import { errMsg } from '@/api/client';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { EmptyState, ListSkeleton, PageHeader } from '@/components/common';
import { timeAgo } from '@/lib/utils';
import type { Job } from '@/lib/types';

export default function Jobs() {
  const qc = useQueryClient();
  const [filters, setFilters] = useState({ q: '', location: '', jobType: '', minSalary: '', skills: '', page: 1 });
  const [tab, setTab] = useState<'all' | 'saved'>('all');
  const [applying, setApplying] = useState<Job | null>(null);
  const [cover, setCover] = useState('');

  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v !== 0));
  const list = useQuery({ queryKey: ['jobs', params], queryFn: () => jobsApi.list(params), enabled: tab === 'all', placeholderData: (p) => p });
  const saved = useQuery({ queryKey: ['jobs-saved'], queryFn: jobsApi.saved });
  const mine = useQuery({ queryKey: ['applications'], queryFn: jobsApi.mine });

  const appliedIds = new Set(mine.data?.map((a) => a.jobId?._id));
  const savedIds = new Set(saved.data?.map((j) => j._id));

  const toggle = useMutation({ mutationFn: jobsApi.toggleSave, onSuccess: (r) => { toast.success(r.saved ? 'Job saved' : 'Removed from saved'); qc.invalidateQueries({ queryKey: ['jobs-saved'] }); }, onError: (e) => toast.error(errMsg(e)) });
  const apply = useMutation({
    mutationFn: () => jobsApi.apply(applying!._id, cover || undefined),
    onSuccess: () => { toast.success('Application submitted!'); setApplying(null); setCover(''); qc.invalidateQueries({ queryKey: ['applications'] }); qc.invalidateQueries({ queryKey: ['candidate-dashboard'] }); },
    onError: (e) => toast.error(errMsg(e)),
  });

  const set = (k: string) => (e: { target: { value: string } }) => setFilters((p) => ({ ...p, [k]: e.target.value, page: 1 }));
  const items = tab === 'all' ? list.data?.items : saved.data;
  const loading = tab === 'all' ? list.isLoading : saved.isLoading;

  return (
    <>
      <PageHeader title="Find your next job" subtitle="Search, filter, save and apply" />
      <div className="mb-4 flex gap-2">
        {(['all', 'saved'] as const).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} onClick={() => setTab(t)} className="capitalize">{t === 'all' ? 'All jobs' : `Saved (${saved.data?.length ?? 0})`}</Button>)}
      </div>

      {tab === 'all' && (
        <Card className="mb-6 grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2"><Search size={16} className="absolute left-3 top-3 text-muted-foreground" /><Input className="pl-9" placeholder="Title, keyword…" value={filters.q} onChange={set('q')} /></div>
          <Input placeholder="Location" value={filters.location} onChange={set('location')} />
          <Select value={filters.jobType} onChange={set('jobType')}><option value="">Any type</option>{['full-time', 'part-time', 'contract', 'internship', 'remote'].map((t) => <option key={t}>{t}</option>)}</Select>
          <Input placeholder="Skills (comma sep.)" value={filters.skills} onChange={set('skills')} />
        </Card>
      )}

      {loading ? <ListSkeleton /> : !items?.length ? <EmptyState title="No jobs found" description="Try adjusting your filters." /> : (
        <div className="space-y-3">
          {items.map((j, i) => (
            <motion.div key={j._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="transition hover:border-primary/50">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">{j.title}</h3>
                    <p className="text-sm text-muted-foreground">{j.recruiterId?.companyName} · {timeAgo(j.createdAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="icon" variant="outline" aria-label="Save job" onClick={() => toggle.mutate(j._id)}>{savedIds.has(j._id) ? <BookmarkCheck size={16} className="text-primary" /> : <Bookmark size={16} />}</Button>
                    {appliedIds.has(j._id) ? <Badge tone="success" className="self-center">Applied</Badge> : <Button size="sm" onClick={() => setApplying(j)}>Apply</Button>}
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{j.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone="muted"><MapPin size={12} className="mr-1" />{j.location}</Badge>
                  <Badge tone="muted" >{j.jobType}</Badge>
                  {j.salary?.max ? <Badge tone="muted"><Wallet size={12} className="mr-1" />{j.salary.currency} {j.salary.min.toLocaleString()}–{j.salary.max.toLocaleString()}</Badge> : null}
                  <Badge tone="muted">{j.experienceMin}+ yrs</Badge>
                  {j.skills.map((s) => <Badge key={s}>{s}</Badge>)}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {tab === 'all' && list.data && list.data.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}>Prev</Button>
          <span className="text-sm text-muted-foreground">Page {list.data.page} / {list.data.pages}</span>
          <Button variant="outline" size="sm" disabled={filters.page >= list.data.pages} onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}>Next</Button>
        </div>
      )}

      {applying && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setApplying(null)}>
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={(e) => e.stopPropagation()} className="glass w-full max-w-lg space-y-4 bg-card p-6">
            <h3 className="text-lg font-bold">Apply to {applying.title}</h3>
            <Textarea placeholder="Cover letter (optional)" value={cover} onChange={(e) => setCover(e.target.value)} />
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setApplying(null)}>Cancel</Button><Button disabled={apply.isPending} onClick={() => apply.mutate()}>{apply.isPending ? 'Submitting…' : 'Submit application'}</Button></div>
          </motion.div>
        </div>
      )}
    </>
  );
}
