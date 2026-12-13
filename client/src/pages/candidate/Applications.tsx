import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Calendar, ExternalLink } from 'lucide-react';
import { jobsApi } from '@/api/endpoints';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState, ListSkeleton, PageHeader } from '@/components/common';
import { formatDate } from '@/lib/utils';
import type { ApplicationStatus } from '@/lib/types';

export const STATUS_TONE: Record<ApplicationStatus, 'muted' | 'default' | 'accent' | 'warning' | 'success' | 'danger'> = {
  applied: 'muted', reviewing: 'default', shortlisted: 'accent', interview: 'warning', accepted: 'success', rejected: 'danger',
};
const STEPS: ApplicationStatus[] = ['applied', 'reviewing', 'shortlisted', 'interview', 'accepted'];

export default function Applications() {
  const { data, isLoading } = useQuery({ queryKey: ['applications'], queryFn: jobsApi.mine });
  return (
    <>
      <PageHeader title="My applications" subtitle="Track every application in one place" />
      {isLoading ? <ListSkeleton /> : !data?.length ? (
        <EmptyState title="No applications yet" description="Find a role you love and apply in one click." action={<Button asChild><Link to="/app/jobs">Browse jobs</Link></Button>} />
      ) : (
        <div className="space-y-3">
          {data.map((a) => {
            const step = STEPS.indexOf(a.status);
            return (
              <Card key={a._id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold">{a.jobId?.title ?? 'Job removed'}</h3>
                    <p className="text-xs text-muted-foreground">{a.jobId?.recruiterId?.companyName} · Applied {formatDate(a.createdAt)} · {a.matchScore}% match</p>
                  </div>
                  <Badge tone={STATUS_TONE[a.status]} className="capitalize">{a.status}</Badge>
                </div>
                {a.status !== 'rejected' && (
                  <div className="mt-4 flex items-center gap-1">
                    {STEPS.map((s, i) => (
                      <div key={s} className="flex-1">
                        <div className={`h-1.5 rounded-full ${i <= step ? 'bg-gradient-to-r from-primary to-accent' : 'bg-muted'}`} />
                        <p className="mt-1 hidden text-[10px] capitalize text-muted-foreground sm:block">{s}</p>
                      </div>
                    ))}
                  </div>
                )}
                {a.interviewSchedule && (
                  <p className="mt-3 flex flex-wrap items-center gap-2 text-sm"><Calendar size={14} className="text-warning" /> Interview: {new Date(a.interviewSchedule.at).toLocaleString()}
                    {a.interviewSchedule.link && <a href={a.interviewSchedule.link} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-primary">Join <ExternalLink size={12} /></a>}</p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
