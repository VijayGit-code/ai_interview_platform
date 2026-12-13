import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { toast } from 'sonner';
import { Briefcase, ClipboardList, Mic, Users } from 'lucide-react';
import { adminApi } from '@/api/endpoints';
import { errMsg } from '@/api/client';
import { Badge, Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { CardSkeletons, EmptyState, ListSkeleton, PageHeader, StatCard } from '@/components/common';
import { PALETTE, chartTip } from '@/pages/candidate/Analytics';
import { useAppSelector } from '@/store';
import { formatDate } from '@/lib/utils';

const axis = { stroke: 'hsl(var(--muted-foreground))', fontSize: 12 };

export function AdminDashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-analytics'], queryFn: adminApi.analytics });
  if (isLoading || !data) return <><PageHeader title="Platform overview" /><CardSkeletons /></>;
  const failRate = data.aiUsage.totals.calls ? Math.round((data.aiUsage.totals.failures / data.aiUsage.totals.calls) * 100) : 0;
  return (
    <>
      <PageHeader title="Platform overview" subtitle="Users, activity and AI usage" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={data.totals.users} icon={<Users />} />
        <StatCard label="Jobs" value={data.totals.jobs} icon={<Briefcase />} delay={0.06} />
        <StatCard label="Applications" value={data.totals.applications} icon={<ClipboardList />} delay={0.12} />
        <StatCard label="Mock interviews" value={data.totals.interviews} icon={<Mic />} delay={0.18} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardTitle className="mb-3">User growth</CardTitle>
          {data.userGrowth.length ? <div className="h-60"><ResponsiveContainer><LineChart data={data.userGrowth}><CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" /><XAxis dataKey="month" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...chartTip} /><Line dataKey="users" stroke={PALETTE[0]} strokeWidth={3} dot /></LineChart></ResponsiveContainer></div> : <EmptyState title="No data" />}
        </Card>
        <Card><CardTitle className="mb-3">Users by role</CardTitle>
          <div className="h-60"><ResponsiveContainer><PieChart><Pie data={data.usersByRole} dataKey="count" nameKey="role" innerRadius={50} outerRadius={85} paddingAngle={3}>{data.usersByRole.map((_, i) => <Cell key={i} fill={PALETTE[i]} />)}</Pie><Tooltip {...chartTip} /><Legend /></PieChart></ResponsiveContainer></div>
        </Card>
        <Card className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><CardTitle>AI usage monitor</CardTitle><div className="flex gap-2"><Badge>{data.aiUsage.totals.calls} calls</Badge><Badge tone={failRate > 10 ? 'danger' : 'success'}>{failRate}% failures</Badge></div></div>
          {data.aiUsage.byFeature.length ? (
            <>
              <div className="h-56"><ResponsiveContainer><BarChart data={data.aiUsage.byFeature}><CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" /><XAxis dataKey="feature" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...chartTip} /><Legend /><Bar dataKey="calls" fill={PALETTE[0]} radius={[6, 6, 0, 0]} /><Bar dataKey="fallbacks" fill={PALETTE[3]} radius={[6, 6, 0, 0]} /><Bar dataKey="failures" fill={PALETTE[4]} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
              <div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Feature</th><th>Calls</th><th>Fallbacks</th><th>Failures</th><th>Avg latency</th></tr></thead><tbody>{data.aiUsage.byFeature.map((f) => <tr key={f.feature} className="border-t"><td className="py-2 font-medium">{f.feature}</td><td>{f.calls}</td><td>{f.fallbacks}</td><td>{f.failures}</td><td>{f.avgLatencyMs} ms</td></tr>)}</tbody></table></div>
            </>
          ) : <EmptyState title="No AI calls recorded yet" />}
        </Card>
      </div>
    </>
  );
}

export function AdminUsers() {
  const qc = useQueryClient();
  const me = useAppSelector((s) => s.auth.user)!;
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const params = { role: role || undefined, q: q || undefined, page };
  const { data, isLoading } = useQuery({ queryKey: ['admin-users', params], queryFn: () => adminApi.users(params), placeholderData: (p) => p });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-users'] });
  const active = useMutation({ mutationFn: (v: { id: string; on: boolean }) => adminApi.setActive(v.id, v.on), onSuccess: refresh, onError: (e) => toast.error(errMsg(e)) });
  const del = useMutation({ mutationFn: adminApi.deleteUser, onSuccess: () => { toast.success('User deleted'); refresh(); }, onError: (e) => toast.error(errMsg(e)) });

  return (
    <>
      <PageHeader title="Users" subtitle="Manage candidates, recruiters and admins" />
      <Card className="mb-4 grid gap-3 sm:grid-cols-3"><Input placeholder="Search name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /><Select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">All roles</option><option>candidate</option><option>recruiter</option><option>admin</option></Select></Card>
      {isLoading ? <ListSkeleton /> : !data?.items.length ? <EmptyState title="No users found" /> : (
        <Card className="overflow-x-auto p-0"><table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-3">Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th /></tr></thead>
          <tbody>{data.items.map((u) => (
            <tr key={u._id} className="border-t">
              <td className="p-3 font-medium">{u.name}</td><td>{u.email}</td><td><Badge tone="muted" className="capitalize">{u.role}</Badge></td><td>{formatDate(u.createdAt)}</td>
              <td><Badge tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'active' : 'disabled'}</Badge></td>
              <td className="space-x-1 p-3 text-right">{u._id !== me.id && <>
                <Button size="sm" variant="outline" onClick={() => active.mutate({ id: u._id, on: !u.isActive })}>{u.isActive ? 'Disable' : 'Enable'}</Button>
                <Button size="sm" variant="destructive" onClick={() => confirm(`Delete ${u.name} and all related data?`) && del.mutate(u._id)}>Delete</Button></>}</td>
            </tr>))}</tbody>
        </table></Card>
      )}
      {data && data.pages > 1 && <div className="mt-4 flex items-center justify-center gap-3"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button><span className="text-sm text-muted-foreground">{page} / {data.pages}</span><Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button></div>}
    </>
  );
}

export function AdminJobs() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-jobs'], queryFn: adminApi.jobs });
  const set = useMutation({ mutationFn: (v: { id: string; s: 'open' | 'closed' }) => adminApi.setJobStatus(v.id, v.s), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-jobs'] }), onError: (e) => toast.error(errMsg(e)) });
  return (
    <>
      <PageHeader title="All jobs" subtitle="Moderate postings across the platform" />
      {isLoading ? <ListSkeleton /> : !data?.length ? <EmptyState title="No jobs" /> : (
        <div className="space-y-3">{data.map((j) => (
          <Card key={j._id} className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-bold">{j.title}</h3><p className="text-xs text-muted-foreground">{j.recruiterId?.companyName} · {j.location} · {formatDate(j.createdAt)}</p></div>
            <div className="flex items-center gap-2"><Badge tone={j.status === 'open' ? 'success' : 'muted'}>{j.status}</Badge><Button size="sm" variant="outline" onClick={() => set.mutate({ id: j._id, s: j.status === 'open' ? 'closed' : 'open' })}>{j.status === 'open' ? 'Take down' : 'Restore'}</Button></div>
          </Card>))}</div>
      )}
    </>
  );
}
