import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckSquare } from 'lucide-react';
import { format, isPast } from 'date-fns';
import clsx from 'clsx';
import { useGetTasksQuery } from '../features/tasks/tasksApi.js';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { Input, Select } from '../components/ui/Field.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { PRIORITY_STYLES, TASK_STATUS_LABELS } from '../lib/constants.js';

const STATUS_DOT = { backlog: 'bg-slate-400', in_progress: 'bg-blue-500', completed: 'bg-emerald-500' };

export default function TasksPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [scope, setScope] = useState('me'); // 'me' | 'all'
  const debouncedSearch = useDebounce(search);

  const { data, isLoading, isFetching } = useGetTasksQuery({
    page,
    limit: 15,
    search: debouncedSearch,
    status,
    priority,
    assignee: scope === 'me' ? 'me' : undefined,
    sort: '-updatedAt',
  });

  const tasks = data?.data || [];
  const resetPage = () => setPage(1);

  return (
    <div>
      <PageHeader title="Tasks" subtitle="Filter and track tasks across all your projects." />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
            className="pl-9"
          />
        </div>
        <Select value={scope} onChange={(e) => { setScope(e.target.value); resetPage(); }}>
          <option value="me">My tasks</option>
          <option value="all">All tasks</option>
        </Select>
        <Select value={status} onChange={(e) => { setStatus(e.target.value); resetPage(); }}>
          <option value="">All statuses</option>
          <option value="backlog">Backlog</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </Select>
        <Select value={priority} onChange={(e) => { setPriority(e.target.value); resetPage(); }}>
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20 text-slate-300"><Spinner size={8} /></div>
      ) : tasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title="No tasks found" description="Try adjusting your filters." />
      ) : (
        <div className={clsx('card divide-y divide-slate-100', isFetching && 'opacity-60')}>
          {tasks.map((t) => {
            const overdue = t.dueDate && isPast(new Date(t.dueDate)) && t.status !== 'completed';
            return (
              <Link key={t._id} to={`/tasks/${t._id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                <span className={clsx('h-2.5 w-2.5 shrink-0 rounded-full', STATUS_DOT[t.status])} title={TASK_STATUS_LABELS[t.status]} />
                <div className="min-w-0 flex-1">
                  <p className={clsx('truncate text-sm font-medium', t.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-700')}>
                    {t.title}
                  </p>
                  <p className="text-xs text-slate-400">{t.project?.name}</p>
                </div>
                <Badge className={PRIORITY_STYLES[t.priority]}>{t.priority}</Badge>
                {t.dueDate && (
                  <span className={clsx('hidden text-xs sm:block', overdue ? 'font-medium text-red-500' : 'text-slate-400')}>
                    {format(new Date(t.dueDate), 'MMM d')}
                  </span>
                )}
                {t.assignee ? <Avatar user={t.assignee} size="sm" /> : <span className="text-[11px] text-slate-300">—</span>}
              </Link>
            );
          })}
        </div>
      )}

      <Pagination meta={data?.meta} page={page} onPageChange={setPage} />
    </div>
  );
}
