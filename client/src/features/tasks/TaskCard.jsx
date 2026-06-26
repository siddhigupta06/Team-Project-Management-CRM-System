import { Link } from 'react-router-dom';
import { Calendar, MessageSquare } from 'lucide-react';
import { format, isPast } from 'date-fns';
import clsx from 'clsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { PRIORITY_STYLES } from '../../lib/constants.js';

export function TaskCard({ task, draggable, onDragStart }) {
  const overdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'completed';

  return (
    <Link
      to={`/tasks/${task._id}`}
      draggable={draggable}
      onDragStart={(e) => onDragStart?.(e, task)}
      className="card block cursor-pointer p-3 transition hover:shadow-md hover:ring-1 hover:ring-brand-200"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-snug text-slate-800">{task.title}</p>
        <Badge className={clsx('shrink-0', PRIORITY_STYLES[task.priority])}>{task.priority}</Badge>
      </div>

      {task.tags?.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {task.tags.slice(0, 3).map((t) => (
            <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">
              #{t}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          {task.dueDate && (
            <span className={clsx('flex items-center gap-1', overdue && 'font-medium text-red-500')}>
              <Calendar size={12} />
              {format(new Date(task.dueDate), 'MMM d')}
            </span>
          )}
        </div>
        {task.assignee ? (
          <Avatar user={task.assignee} size="sm" />
        ) : (
          <span className="text-[11px] text-slate-300">Unassigned</span>
        )}
      </div>
    </Link>
  );
}

export default TaskCard;
