import { useState } from 'react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { TaskCard } from './TaskCard.jsx';
import { useUpdateTaskStatusMutation } from './tasksApi.js';
import { getErrorMessage } from '../../lib/getErrorMessage.js';
import { TASK_STATUS_COLUMNS } from '../../lib/constants.js';

// drag-and-drop board; backend validates the status transition on drop
export function TaskBoard({ tasks = [] }) {
  const [updateStatus] = useUpdateTaskStatusMutation();
  const [dragOver, setDragOver] = useState(null);

  const grouped = TASK_STATUS_COLUMNS.reduce((acc, col) => {
    acc[col.key] = tasks.filter((t) => t.status === col.key);
    return acc;
  }, {});

  const onDragStart = (e, task) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ id: task._id, status: task.status }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDrop = async (e, status) => {
    e.preventDefault();
    setDragOver(null);
    try {
      const { id, status: from } = JSON.parse(e.dataTransfer.getData('text/plain'));
      if (from === status) return;
      await updateStatus({ id, status }).unwrap();
      toast.success('Task moved');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not move task'));
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {TASK_STATUS_COLUMNS.map((col) => (
        <div
          key={col.key}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(col.key);
          }}
          onDragLeave={() => setDragOver((c) => (c === col.key ? null : c))}
          onDrop={(e) => onDrop(e, col.key)}
          className={clsx(
            'flex flex-col rounded-xl border bg-slate-50/60 p-3 transition',
            dragOver === col.key ? 'border-brand-300 bg-brand-50/50' : 'border-slate-200'
          )}
        >
          <div className="mb-3 flex items-center gap-2 px-1">
            <span className={clsx('h-2.5 w-2.5 rounded-full', col.accent)} />
            <h3 className="text-sm font-semibold text-slate-700">{col.label}</h3>
            <span className="ml-auto rounded-full bg-slate-200 px-2 text-xs font-medium text-slate-600">
              {grouped[col.key].length}
            </span>
          </div>

          <div className="flex max-h-[60vh] min-h-[120px] flex-col gap-2 overflow-y-auto scrollbar-thin pr-1">
            {grouped[col.key].length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-300">Drop tasks here</p>
            ) : (
              grouped[col.key].map((task) => (
                <TaskCard key={task._id} task={task} draggable onDragStart={onDragStart} />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default TaskBoard;
