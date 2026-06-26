import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Plus, Search, FolderKanban } from 'lucide-react';
import { useGetProjectsQuery } from '../features/projects/projectsApi.js';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { ProjectFormModal } from '../features/projects/ProjectFormModal.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { Input, Select } from '../components/ui/Field.jsx';
import { AvatarGroup } from '../components/ui/Avatar.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { ROLES, PROJECT_STATUS_STYLES, PRIORITY_STYLES } from '../lib/constants.js';

function ProgressBar({ stats }) {
  const total = stats?.total || 0;
  const done = stats?.completed || 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-slate-400">
        <span>{total} tasks</span>
        <span>{pct}% done</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const user = useSelector(selectCurrentUser);
  const canCreate = user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER;

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading, isFetching } = useGetProjectsQuery({
    page,
    limit: 9,
    search: debouncedSearch,
    status,
  });

  const projects = data?.data || [];

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Plan and track work across your teams."
        actions={
          canCreate && (
            <Button onClick={() => setModalOpen(true)}>
              <Plus size={16} /> New project
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <Input
            placeholder="Search projects..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="sm:w-48"
        >
          <option value="">All statuses</option>
          <option value="planning">Planning</option>
          <option value="active">Active</option>
          <option value="on_hold">On hold</option>
          <option value="completed">Completed</option>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20 text-slate-300">
          <Spinner size={8} />
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description={canCreate ? 'Create your first project to get started.' : 'You have not been added to any projects yet.'}
          action={canCreate && <Button onClick={() => setModalOpen(true)}><Plus size={16} /> New project</Button>}
        />
      ) : (
        <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 ${isFetching ? 'opacity-60' : ''}`}>
          {projects.map((p) => (
            <Link
              key={p._id}
              to={`/projects/${p._id}`}
              className="card flex flex-col p-5 transition hover:shadow-md hover:ring-1 hover:ring-brand-200"
            >
              <div className="mb-2 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {p.key && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-500">
                      {p.key}
                    </span>
                  )}
                  <Badge className={PRIORITY_STYLES[p.priority]}>{p.priority}</Badge>
                </div>
                <Badge className={PROJECT_STATUS_STYLES[p.status]}>{p.status.replace('_', ' ')}</Badge>
              </div>
              <h3 className="text-base font-semibold text-slate-800">{p.name}</h3>
              <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-500">
                {p.description || 'No description provided.'}
              </p>
              <div className="mt-4">
                <ProgressBar stats={p.taskStats} />
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <AvatarGroup users={(p.members || []).map((m) => m.user)} />
                {p.client && <span className="text-xs text-slate-400">{p.client.company || p.client.name}</span>}
              </div>
            </Link>
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} page={page} onPageChange={setPage} />

      <ProjectFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
