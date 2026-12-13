import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Trash2, X } from 'lucide-react';
import { candidateApi } from '@/api/endpoints';
import { errMsg } from '@/api/client';
import { Badge, Card, CardTitle, Progress } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/input';
import { ListSkeleton, PageHeader } from '@/components/common';

interface Edu { institution: string; degree: string; year?: string }
interface Exp { company: string; title: string; years: number; description?: string }

export default function Profile() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['candidate-profile'], queryFn: candidateApi.profile });
  const [f, setF] = useState({ headline: '', phone: '', location: '', summary: '' });
  const [skills, setSkills] = useState<string[]>([]);
  const [skill, setSkill] = useState('');
  const [edu, setEdu] = useState<Edu[]>([]);
  const [exp, setExp] = useState<Exp[]>([]);

  useEffect(() => {
    if (!data) return;
    setF({ headline: data.headline ?? '', phone: data.phone ?? '', location: data.location ?? '', summary: data.summary ?? '' });
    setSkills(data.skills ?? []); setEdu(data.education ?? []); setExp(data.experience ?? []);
  }, [data]);

  const save = useMutation({
    mutationFn: () => candidateApi.updateProfile({ ...f, skills, education: edu, experience: exp.map((e) => ({ ...e, years: Number(e.years) || 0 })) }),
    onSuccess: () => { toast.success('Profile saved'); qc.invalidateQueries({ queryKey: ['candidate-profile'] }); qc.invalidateQueries({ queryKey: ['candidate-dashboard'] }); },
    onError: (e) => toast.error(errMsg(e)),
  });

  const addSkill = () => { const s = skill.trim().toLowerCase(); if (s && !skills.includes(s)) setSkills([...skills, s]); setSkill(''); };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };

  if (isLoading) return <><PageHeader title="Profile" /><ListSkeleton /></>;

  return (
    <form onSubmit={submit}>
      <PageHeader title="My profile" subtitle="A complete profile ranks higher in recruiter searches" action={<Button disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save changes'}</Button>} />
      <Card className="mb-6"><div className="mb-2 flex justify-between text-sm"><span>Profile completion</span><span className="font-bold">{data?.profileCompletion ?? 0}%</span></div><Progress value={data?.profileCompletion ?? 0} /></Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <CardTitle>Basics</CardTitle>
          <Field label="Headline"><Input value={f.headline} onChange={set('headline')} placeholder="Full Stack Developer | React & Node" maxLength={140} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field><Field label="Location"><Input value={f.location} onChange={set('location')} /></Field></div>
          <Field label="Summary"><Textarea value={f.summary} onChange={set('summary')} maxLength={2000} /></Field>
        </Card>

        <Card className="space-y-4">
          <CardTitle>Skills</CardTitle>
          <div className="flex gap-2"><Input value={skill} onChange={(e) => setSkill(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} placeholder="Add a skill and press Enter" /><Button type="button" variant="outline" onClick={addSkill}><Plus size={16} /></Button></div>
          <div className="flex flex-wrap gap-2">{skills.map((s) => <Badge key={s} className="gap-1">{s}<button type="button" aria-label={`Remove ${s}`} onClick={() => setSkills(skills.filter((x) => x !== s))}><X size={12} /></button></Badge>)}</div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between"><CardTitle>Education</CardTitle><Button type="button" size="sm" variant="outline" onClick={() => setEdu([...edu, { institution: '', degree: '', year: '' }])}><Plus size={14} />Add</Button></div>
          {edu.map((e, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_80px_auto] items-end gap-2">
              <Input placeholder="Institution" value={e.institution} onChange={(ev) => setEdu(edu.map((x, j) => (j === i ? { ...x, institution: ev.target.value } : x)))} />
              <Input placeholder="Degree" value={e.degree} onChange={(ev) => setEdu(edu.map((x, j) => (j === i ? { ...x, degree: ev.target.value } : x)))} />
              <Input placeholder="Year" value={e.year ?? ''} onChange={(ev) => setEdu(edu.map((x, j) => (j === i ? { ...x, year: ev.target.value } : x)))} />
              <Button type="button" size="icon" variant="ghost" aria-label="Remove" onClick={() => setEdu(edu.filter((_, j) => j !== i))}><Trash2 size={16} /></Button>
            </div>
          ))}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between"><CardTitle>Experience</CardTitle><Button type="button" size="sm" variant="outline" onClick={() => setExp([...exp, { company: '', title: '', years: 0 }])}><Plus size={14} />Add</Button></div>
          {exp.map((e, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_70px_auto] items-end gap-2">
              <Input placeholder="Company" value={e.company} onChange={(ev) => setExp(exp.map((x, j) => (j === i ? { ...x, company: ev.target.value } : x)))} />
              <Input placeholder="Title" value={e.title} onChange={(ev) => setExp(exp.map((x, j) => (j === i ? { ...x, title: ev.target.value } : x)))} />
              <Input type="number" min={0} step={0.5} placeholder="Yrs" value={e.years} onChange={(ev) => setExp(exp.map((x, j) => (j === i ? { ...x, years: Number(ev.target.value) } : x)))} />
              <Button type="button" size="icon" variant="ghost" aria-label="Remove" onClick={() => setExp(exp.filter((_, j) => j !== i))}><Trash2 size={16} /></Button>
            </div>
          ))}
        </Card>
      </div>
    </form>
  );
}
