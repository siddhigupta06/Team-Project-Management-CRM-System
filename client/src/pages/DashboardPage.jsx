import { Link } from 'react-router-dom';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
  FolderKanban, CheckSquare, Clock, AlertTriangle, Contact, TrendingUp,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useGetDashboardSummaryQuery } from '../features/dashboard/dashboardApi.js';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { TASK_STATUS_LABELS, PRIORITY_STYLES, CLIENT_STATUS_STYLES } from '../lib/constants.js';

const STATUS_COLORS = { backlog: '#94a3b8', in_progress: '#3b82f6', completed: '#10b981' };
const PIPELINE_COLORS = { lead: '#94a3b8', prospect: '#f59e0b', customer: '#10b981' };

function KpiCard({ icon: Icon, label, value, accent, sub }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-bold text-slate-800">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
        </div>
        <span className={`rounded-xl p-2.5 ${accent}`}>
          <Icon size={20} />
        </span>
      </div>
    </div>
  );
}

const money = (n) => `$${Number(n || 0).toLocaleString()}`;

export default function DashboardPage() {
  const { data, isLoading } = useGetDashboardSummaryQuery();

  if (isLoading) return <PageLoader />;
  const d = data?.data;
  if (!d) return <EmptyState title="No data yet" />;

  const { kpis, tasksByStatus, teamWorkload, clientPipeline, recentTasks } = d;

  const statusData = Object.entries(tasksByStatus).map(([key, value]) => ({
    name: TASK_STATUS_LABELS[key] || key,
    key,
    value,
  }));
  const pipelineData = Object.entries(clientPipeline).map(([key, value]) => ({ name: key, key, value }));
  const hasTasks = statusData.some((s) => s.value > 0);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="A snapshot of your projects, tasks and pipeline." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard icon={FolderKanban} label="Projects" value={kpis.projects} accent="bg-brand-50 text-brand-600" />
        <KpiCard
          icon={CheckSquare}
          label="Tasks"
          value={kpis.tasks}
          sub={`${kpis.completionRate}% completed`}
          accent="bg-emerald-50 text-emerald-600"
        />
        <KpiCard icon={Clock} label="In Progress" value={kpis.inProgressTasks} accent="bg-blue-50 text-blue-600" />
        <KpiCard
          icon={AlertTriangle}
          label="Overdue"
          value={kpis.overdueTasks}
          accent="bg-red-50 text-red-600"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Task status chart */}
        <div className="card p-5 lg:col-span-1">
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Task Status</h3>
          {hasTasks ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {statusData.map((entry) => (
                    <Cell key={entry.key} fill={STATUS_COLORS[entry.key]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">No tasks yet</p>
          )}
          <div className="mt-2 flex justify-center gap-4 text-xs text-slate-500">
            {statusData.map((s) => (
              <span key={s.key} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[s.key] }} />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </div>

        {/* Team workload */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Team Workload (open tasks)</h3>
          {teamWorkload?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={teamWorkload} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="open" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">No assigned open tasks</p>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Client pipeline */}
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">Client Pipeline</h3>
            <Contact size={16} className="text-slate-400" />
          </div>
          <div className="space-y-3">
            {pipelineData.map((p) => (
              <div key={p.key}>
                <div className="mb-1 flex justify-between text-xs">
                  <Badge className={CLIENT_STATUS_STYLES[p.key]}>{p.name}</Badge>
                  <span className="font-medium text-slate-600">{p.value}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <div>
              <p className="flex items-center gap-1 text-xs text-slate-400">
                <TrendingUp size={12} /> Pipeline value
              </p>
              <p className="text-lg font-bold text-slate-800">{money(kpis.pipelineValue)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Won (customers)</p>
              <p className="text-lg font-bold text-emerald-600">{money(kpis.wonValue)}</p>
            </div>
          </div>
        </div>

        {/* Recent activity */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Recently Updated Tasks</h3>
          {recentTasks?.length ? (
            <ul className="divide-y divide-slate-100">
              {recentTasks.map((t) => (
                <li key={t._id}>
                  <Link to={`/tasks/${t._id}`} className="flex items-center justify-between py-2.5 hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-700">{t.title}</p>
                      <p className="text-xs text-slate-400">{t.project?.name}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={PRIORITY_STYLES[t.priority]}>{t.priority}</Badge>
                      <span className="hidden text-xs text-slate-400 sm:block">
                        {formatDistanceToNow(new Date(t.updatedAt), { addSuffix: true })}
                      </span>
                      {t.assignee && <Avatar user={t.assignee} size="sm" />}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">No recent activity</p>
          )}
        </div>
      </div>
    </div>
  );
}
