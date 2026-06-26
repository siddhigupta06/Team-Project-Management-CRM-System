import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { ArrowLeft, Pencil, Trash2, Send } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';
import {
  useGetTaskQuery,
  useUpdateTaskStatusMutation,
  useDeleteTaskMutation,
  useGetTaskCommentsQuery,
  useAddTaskCommentMutation,
} from '../features/tasks/tasksApi.js';
import { useGetProjectQuery } from '../features/projects/projectsApi.js';
import { TaskFormModal } from '../features/tasks/TaskFormModal.jsx';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Textarea } from '../components/ui/Field.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { getErrorMessage } from '../lib/getErrorMessage.js';
import { PRIORITY_STYLES, TASK_STATUS_LABELS } from '../lib/constants.js';

const TRANSITIONS = {
  backlog: ['in_progress'],
  in_progress: ['backlog', 'completed'],
  completed: ['in_progress'],
};

export default function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);

  const { data, isLoading, error } = useGetTaskQuery(id);
  const task = data?.data?.task;
  const { data: commentsData } = useGetTaskCommentsQuery(id, { skip: !task });
  const { data: projectData } = useGetProjectQuery(task?.project?._id || task?.project, { skip: !task });

  const [updateStatus, { isLoading: changingStatus }] = useUpdateTaskStatusMutation();
  const [deleteTask, { isLoading: deleting }] = useDeleteTaskMutation();
  const [addComment, { isLoading: commenting }] = useAddTaskCommentMutation();

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [comment, setComment] = useState('');

  if (isLoading) return <PageLoader />;
  if (error || !task)
    return <EmptyState title="Task not found" action={<Link to="/tasks" className="btn-secondary">Back to tasks</Link>} />;

  const comments = commentsData?.data || [];
  const members = projectData?.data?.project?.members || [];

  const move = async (status) => {
    try {
      await updateStatus({ id, status }).unwrap();
      toast.success(`Moved to ${TASK_STATUS_LABELS[status]}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTask(id).unwrap();
      toast.success('Task deleted');
      navigate(task.project?._id ? `/projects/${task.project._id}` : '/tasks');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      await addComment({ id, body: comment.trim() }).unwrap();
      setComment('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to={task.project?._id ? `/projects/${task.project._id}` : '/tasks'}
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        <ArrowLeft size={16} /> {task.project?.name || 'Tasks'}
      </Link>

      <div className="card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800">{task.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge className="bg-slate-100 text-slate-600">{TASK_STATUS_LABELS[task.status]}</Badge>
              <Badge className={PRIORITY_STYLES[task.priority]}>{task.priority}</Badge>
              {task.dueDate && (
                <span className="text-xs text-slate-400">Due {format(new Date(task.dueDate), 'MMM d, yyyy')}</span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil size={16} />
            </Button>
            <Button variant="secondary" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={16} className="text-red-500" />
            </Button>
          </div>
        </div>

        {task.description && <p className="mt-4 whitespace-pre-wrap text-sm text-slate-600">{task.description}</p>}

        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-400">Assignee</p>
            {task.assignee ? (
              <div className="mt-1 flex items-center gap-2">
                <Avatar user={task.assignee} size="sm" />
                <span className="text-slate-700">{task.assignee.name}</span>
              </div>
            ) : (
              <p className="mt-1 text-slate-400">Unassigned</p>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-400">Created by</p>
            <p className="mt-1 text-slate-700">{task.createdBy?.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Created</p>
            <p className="mt-1 text-slate-700">{format(new Date(task.createdAt), 'MMM d, yyyy')}</p>
          </div>
        </div>

        {/* Workflow transitions */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-medium text-slate-400">Move task to</p>
          <div className="flex flex-wrap gap-2">
            {(TRANSITIONS[task.status] || []).map((s) => (
              <Button key={s} variant="secondary" loading={changingStatus} onClick={() => move(s)}>
                {TASK_STATUS_LABELS[s]}
              </Button>
            ))}
            {(TRANSITIONS[task.status] || []).length === 0 && (
              <span className="text-sm text-slate-400">No transitions available.</span>
            )}
          </div>
        </div>
      </div>

      {/* Comments */}
      <div className="card mt-6 p-6">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">Comments ({comments.length})</h3>

        <form onSubmit={submitComment} className="mb-5 flex gap-2">
          <Avatar user={user} size="sm" />
          <div className="flex-1">
            <Textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment..."
            />
            <div className="mt-2 flex justify-end">
              <Button type="submit" loading={commenting} disabled={!comment.trim()}>
                <Send size={14} /> Comment
              </Button>
            </div>
          </div>
        </form>

        {comments.length === 0 ? (
          <p className="text-sm text-slate-400">No comments yet. Start the conversation.</p>
        ) : (
          <ul className="space-y-4">
            {comments.map((c) => (
              <li key={c._id} className="flex gap-3">
                <Avatar user={c.author} size="sm" />
                <div className={clsx('flex-1 rounded-lg bg-slate-50 px-3 py-2')}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">{c.author?.name}</span>
                    <span className="text-xs text-slate-400">
                      {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-600">{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <TaskFormModal open={editOpen} onClose={() => setEditOpen(false)} task={task} members={members} />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete task?"
        message="This will permanently delete the task and its comments."
      />
    </div>
  );
}
