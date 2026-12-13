import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { UploadCloud, CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';
import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer, Bar, BarChart, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { candidateApi } from '@/api/endpoints';
import { errMsg } from '@/api/client';
import { Badge, Card, CardTitle, Progress } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Field } from '@/components/ui/input';
import { PageHeader, ProgressRing } from '@/components/common';
import { scoreColor } from '@/lib/utils';
import type { ResumeAnalysis } from '@/lib/types';

export default function ResumeAnalyzer() {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [role, setRole] = useState('');
  const [drag, setDrag] = useState(false);
  const [result, setResult] = useState<ResumeAnalysis | null>(null);

  const m = useMutation({
    mutationFn: (file: File) => candidateApi.uploadResume(file, role || undefined),
    onSuccess: (d) => { setResult(d.analysis); toast.success('Resume analyzed'); qc.invalidateQueries({ queryKey: ['candidate-dashboard'] }); },
    onError: (e) => toast.error(errMsg(e)),
  });

  const pick = (file?: File) => {
    if (!file) return;
    if (file.type !== 'application/pdf') return toast.error('Please upload a PDF');
    if (file.size > 5 * 1024 * 1024) return toast.error('Max file size is 5 MB');
    m.mutate(file);
  };

  const breakdown = result ? [
    { name: 'Keywords', value: result.breakdown.keywords }, { name: 'Formatting', value: result.breakdown.formatting },
    { name: 'Experience', value: result.breakdown.experience }, { name: 'Education', value: result.breakdown.education },
  ] : [];

  return (
    <>
      <PageHeader title="AI Resume Analyzer" subtitle="Upload your PDF resume to get an ATS score, missing skills and suggestions" />
      <Card className="mb-6 space-y-4">
        <Field label="Target role (optional, improves missing-skill detection)"><Input placeholder="Full Stack Developer" value={role} onChange={(e) => setRole(e.target.value)} /></Field>
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
          onClick={() => input.current?.click()} role="button" tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
          className={`grid cursor-pointer place-items-center rounded-lg border-2 border-dashed p-10 text-center transition ${drag ? 'border-primary bg-primary/10' : 'hover:border-primary/60'}`}
        >
          <input ref={input} type="file" accept="application/pdf" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {m.isPending ? (
            <div className="space-y-3"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" /><p className="text-sm">Analyzing your resume with AI…</p></div>
          ) : (
            <div className="space-y-2"><UploadCloud className="mx-auto animate-float text-primary" size={40} /><p className="font-semibold">Drag & drop your resume, or click to browse</p><p className="text-xs text-muted-foreground">PDF only · up to 5 MB</p></div>
          )}
        </div>
      </Card>

      {result && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="flex flex-col items-center gap-3"><CardTitle>ATS Score</CardTitle><ProgressRing value={result.atsScore} label="ATS compatibility" /><p className="text-sm text-muted-foreground">{result.name}</p></Card>
            <Card className="lg:col-span-2">
              <CardTitle className="mb-3">Score breakdown</CardTitle>
              <div className="h-52">
                <ResponsiveContainer>
                  <BarChart data={breakdown} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} width={80} />
                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardTitle className="mb-3 flex items-center gap-2"><CheckCircle2 size={18} className="text-success" /> Detected skills</CardTitle>
              <div className="flex flex-wrap gap-2">{result.skills.length ? result.skills.map((s) => <Badge key={s} tone="success">{s}</Badge>) : <p className="text-sm text-muted-foreground">No known skills detected.</p>}</div>
            </Card>
            <Card>
              <CardTitle className="mb-3 flex items-center gap-2"><AlertTriangle size={18} className="text-warning" /> Missing skills</CardTitle>
              <div className="flex flex-wrap gap-2">{result.missingSkills.length ? result.missingSkills.map((s) => <Badge key={s} tone="warning">{s}</Badge>) : <p className="text-sm text-muted-foreground">Nothing critical missing 🎉</p>}</div>
            </Card>
          </div>

          <Card>
            <CardTitle className="mb-3 flex items-center gap-2"><Lightbulb size={18} className="text-accent" /> Improvement suggestions</CardTitle>
            <ul className="space-y-2 text-sm">{result.suggestions.map((s, i) => <li key={i} className="flex gap-2"><span className="text-primary">▸</span>{s}</li>)}</ul>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card><CardTitle className="mb-3">Education</CardTitle>{result.education.length ? result.education.map((e, i) => <p key={i} className="text-sm">{e.degree} — {e.institution} {e.year && <span className="text-muted-foreground">({e.year})</span>}</p>) : <p className="text-sm text-muted-foreground">Not detected</p>}</Card>
            <Card><CardTitle className="mb-3">Experience</CardTitle><p className="text-sm">{result.totalExperienceYears} year(s) total</p>{result.experience.map((e, i) => <p key={i} className="text-sm text-muted-foreground">{e.title} @ {e.company}</p>)}</Card>
          </div>
        </motion.div>
      )}
    </>
  );
}
