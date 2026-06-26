import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, ArrowLeft, LayoutGrid, Users } from 'lucide-react';
import { format } from 'date-fns';
import { useGetProjectQuery, useDeleteProjectMutation } from '../features/projects/projectsApi.js';
import { useGetTasksQuery } from '../features/tasks/tasksApi.js';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { TaskBoard } from '../features/tasks/TaskBoard.jsx';
import { TaskFormModal } from '../features/tasks/TaskFormModal.jsx';
import { ProjectFormModal } from '../features/projects/ProjectFormModal.jsx';
import { ProjectMembers } from '../features/projects/ProjectMembers.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Select } from '../components/ui/Field.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { getErrorMessage } from '../lib/getErrorMessage.js';
import { getSocket } from '../lib/socket.js';
import { ROLES, PROJECT_STATUS_STYLES, PRIORITY_STYLES } from '../lib/constants.js';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);

  const { data, isLoading, error } = useGetProjectQuery(id);
  const project = data?.data?.project;

  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState('');
  const [taskModal, setTaskModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: tasksData, isLoading: tasksLoading } = useGetTasksQuery(
    { project: id, assignee: assignee || undefined, priority: priority || undefined, limit: 200 },
    { skip: !project }
  );
  const [deleteProject, { isLoading: deleting }] = useDeleteProjectMutation();

  // join the project room so other members' task changes update the board live
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !id) return undefined;
    socket.emit('project:join', id);
    return () => socket.emit('project:leave', id);
  }, [id]);

  const canManage = useMemo(() => {
    if (!project || !user) return false;
    if (user.role === ROLES.ADMIN) return true;
    const ownerId = (project.owner?._id || project.owner)?.toString();
    if (ownerId === user.id) return true;
    return (project.members || []).some(
      (m) => (m.user?._id || m.user)?.toString() === user.id && m.role === 'lead'
    );
  }, [project, user]);

  if (isLoading) return <PageLoader />;
  if (error || !project)
    return (
      <EmptyState
        title="Project not found"
        description="It may have been deleted or you don't have access."
        action={<Link to="/projects" className="btn-secondary">Back to projects</Link>}
      />
    );

  const handleDelete = async () => {
    try {
      await deleteProject(id).unwrap();
      toast.success('Project deleted');
      navigate('/projects');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const tasks = tasksData?.data || [];

  return (
    <div>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={16} /> Projects
      </Link>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {project.key && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">{project.key}</span>
            )}
            <h1 className="text-2xl font-bold text-slate-800">{project.name}</h1>
            <Badge className={PROJECT_STATUS_STYLES[project.status]}>{project.status.replace('_', ' ')}</Badge>
            <Badge className={PRIORITY_STYLES[project.priority]}>{project.priority}</Badge>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">{project.description || 'No description.'}</p>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-400">
            <span>Owner: {project.owner?.name}</span>
            {project.client && <span>Client: {project.client.company || project.client.name}</span>}
            {project.dueDate && <span>Due: {format(new Date(project.dueDate), 'MMM d, yyyy')}</span>}
          </div>
        </div>

        <div className="flex shrink-0 gap-2">
          <Button onClick={() => setTaskModal(true)}>
            <Plus size={16} /> Add task
          </Button>
          {canManage && (
            <>
              <Button variant="secondary" onClick={() => setEditModal(true)}>
                <Pencil size={16} />
              </Button>
              <Button variant="secondary" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={16} className="text-red-500" />
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <LayoutGrid size={16} /> Board
            </span>
            <div className="ml-auto flex gap-2">
              <Select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="w-40">
                <option value="">All assignees</option>
                <option value="me">Assigned to me</option>
                {(project.members || []).map((m) => (
                  <option key={m.user?._id} value={m.user?._id}>
                    {m.user?.name}
                  </option>
                ))}
              </Select>
              <Select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-36">
                <option value="">All priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
          </div>

          {tasksLoading ? (
            <PageLoader label="Loading tasks..." />
          ) : tasks.length === 0 ? (
            <EmptyState
              title="No tasks yet"
              description="Create the first task to populate the board."
              action={<Button onClick={() => setTaskModal(true)}><Plus size={16} /> Add task</Button>}
            />
          ) : (
            <TaskBoard tasks={tasks} />
          )}
        </div>

        <div className="lg:col-span-1">
          <ProjectMembers project={project} canManage={canManage} />
        </div>
      </div>

      <TaskFormModal
        open={taskModal}
        onClose={() => setTaskModal(false)}
        projectId={id}
        members={project.members || []}
      />
      <ProjectFormModal open={editModal} onClose={() => setEditModal(false)} project={project} />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete project?"
        message="This will permanently delete the project and all of its tasks."
      />
    </div>
  );
}
