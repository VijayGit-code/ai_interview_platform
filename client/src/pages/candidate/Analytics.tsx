import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { candidateApi } from '@/api/endpoints';
import { Card, CardTitle } from '@/components/ui/card';
import { EmptyState, PageHeader, CardSkeletons } from '@/components/common';

export const chartTip = { contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 } };
export const PALETTE = ['hsl(262 90% 66%)', 'hsl(189 94% 50%)', 'hsl(152 65% 50%)', 'hsl(38 95% 58%)', 'hsl(0 85% 65%)', 'hsl(215 80% 60%)'];
const axis = { stroke: 'hsl(var(--muted-foreground))', fontSize: 12 };

export default function CandidateAnalytics() {
  const { data, isLoading } = useQuery({ queryKey: ['candidate-analytics'], queryFn: candidateApi.analytics });
  if (isLoading) return <><PageHeader title="Analytics" /><CardSkeletons count={4} className="lg:grid-cols-2" /></>;
  if (!data) return null;

  return (
    <>
      <PageHeader title="Analytics" subtitle="Your applications, interview performance and skill growth" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle className="mb-3">Application trends</CardTitle>
          {data.applicationTrends.length ? (
            <div className="h-64"><ResponsiveContainer><AreaChart data={data.applicationTrends}>
              <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={PALETTE[0]} stopOpacity={0.6} /><stop offset="100%" stopColor={PALETTE[0]} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" /><XAxis dataKey="month" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...chartTip} />
              <Area type="monotone" dataKey="applications" stroke={PALETTE[0]} fill="url(#ag)" strokeWidth={2} />
            </AreaChart></ResponsiveContainer></div>
          ) : <EmptyState title="No applications yet" />}
        </Card>

        <Card>
          <CardTitle className="mb-3">Application status</CardTitle>
          {data.statusBreakdown.length ? (
            <div className="h-64"><ResponsiveContainer><PieChart>
              <Pie data={data.statusBreakdown} dataKey="count" nameKey="status" innerRadius={55} outerRadius={90} paddingAngle={3}>{data.statusBreakdown.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}</Pie>
              <Tooltip {...chartTip} /><Legend />
            </PieChart></ResponsiveContainer></div>
          ) : <EmptyState title="No data" />}
        </Card>

        <Card>
          <CardTitle className="mb-3">Interview performance</CardTitle>
          {data.interviewPerformance.length ? (
            <div className="h-64"><ResponsiveContainer><LineChart data={data.interviewPerformance}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" /><XAxis dataKey="attempt" {...axis} label={{ value: 'Attempt', position: 'insideBottom', offset: -2, fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} /><YAxis domain={[0, 100]} {...axis} /><Tooltip {...chartTip} />
              <Line type="monotone" dataKey="score" stroke={PALETTE[1]} strokeWidth={3} dot={{ r: 4 }} />
            </LineChart></ResponsiveContainer></div>
          ) : <EmptyState title="No interviews yet" description="Complete a mock interview to see your progress." />}
        </Card>

        <Card>
          <CardTitle className="mb-3">Skill growth</CardTitle>
          {data.skillGrowth.length ? (
            <div className="h-64"><ResponsiveContainer><RadarChart data={data.skillGrowth}>
              <PolarGrid stroke="hsl(var(--border))" /><PolarAngleAxis dataKey="skill" {...axis} /><PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="score" stroke={PALETTE[2]} fill={PALETTE[2]} fillOpacity={0.35} /><Tooltip {...chartTip} />
            </RadarChart></ResponsiveContainer></div>
          ) : <EmptyState title="No data" description="Skill scores appear after mock interviews." />}
        </Card>
      </div>
    </>
  );
}
