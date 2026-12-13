import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Briefcase, FileText, Mic, Star, FileUp } from 'lucide-react';
import { candidateApi } from '@/api/endpoints';
import { Card, CardTitle, Progress } from '@/components/ui/card';
import { CardSkeletons, EmptyState, PageHeader, ProgressRing, StatCard, ListSkeleton } from '@/components/common';
import { useAppSelector } from '@/store';
import { timeAgo } from '@/lib/utils';
import type { ReactElement } from 'react';

const ICONS: Record<string, ReactElement> = {
  resume_uploaded: <FileUp size={16} />, job_applied: <Briefcase size={16} />, interview_completed: <Mic size={16} />,
};

export default function CandidateDashboard() {
  const { t } = useTranslation();
  const user = useAppSelector((s) => s.auth.user)!;
  const { data, isLoading } = useQuery({ queryKey: ['candidate-dashboard'], queryFn: candidateApi.dashboard });

  return (
    <>
      <PageHeader title={`Hey ${user.name.split(' ')[0]} 👋`} subtitle="Here's how your job search is going" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center gap-3 text-center">
          <CardTitle>{t('dash.profile')}</CardTitle>
          {isLoading ? <div className="skeleton h-36 w-36 rounded-full" /> : <ProgressRing value={data?.profileCompletion ?? 0} label={t('dash.complete')} />}
          <p className="text-xs text-muted-foreground">Add skills, education and a resume to reach 100%.</p>
        </Card>
        <div className="space-y-4 lg:col-span-2">
          {isLoading || !data ? <CardSkeletons count={4} className="lg:grid-cols-2" /> : (
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard label={t('dash.jobsApplied')} value={data.stats.jobsApplied} icon={<Briefcase />} delay={0} />
              <StatCard label={t('dash.interviews')} value={data.stats.interviewsCompleted} icon={<Mic />} delay={0.08} />
              <StatCard label={t('dash.ats')} value={data.stats.atsScore} suffix="%" icon={<FileText />} delay={0.16} />
              <StatCard label={t('dash.skill')} value={data.stats.skillRating} suffix="%" icon={<Star />} delay={0.24} />
            </div>
          )}
          {data && <Card><div className="mb-2 flex justify-between text-sm"><span>Profile strength</span><span className="font-semibold">{data.profileCompletion}%</span></div><Progress value={data.profileCompletion} /></Card>}
        </div>
      </div>

      <Card className="mt-6">
        <CardTitle className="mb-4">{t('dash.activity')}</CardTitle>
        {isLoading ? <ListSkeleton rows={3} /> : !data?.activity.length ? (
          <EmptyState title="No activity yet" description="Upload your resume, take a mock interview or apply to a job to see your timeline." />
        ) : (
          <ol className="relative ml-3 space-y-5 border-l pl-6">
            {data.activity.map((a, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="relative">
                <span className="absolute -left-[39px] grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-white">{ICONS[a.type]}</span>
                <p className="text-sm font-medium">{a.title}</p>
                <p className="text-xs text-muted-foreground">{timeAgo(a.at)}</p>
              </motion.li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}
