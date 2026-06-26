import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../components/ui/Modal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input, Textarea, Select } from '../../components/ui/Field.jsx';
import { getErrorMessage } from '../../lib/getErrorMessage.js';
import { useCreateTaskMutation, useUpdateTaskMutation } from './tasksApi.js';

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export function TaskFormModal({ open, onClose, projectId, members = [], task }) {
  const isEdit = Boolean(task);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [createTask, { isLoading: creating }] = useCreateTaskMutation();
  const [updateTask, { isLoading: updating }] = useUpdateTaskMutation();

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm({
        title: task?.title || '',
        description: task?.description || '',
        priority: task?.priority || 'medium',
        assignee: task?.assignee?._id || task?.assignee || '',
        dueDate: toDateInput(task?.dueDate),
        tags: (task?.tags || []).join(', '),
      });
    }
  }, [open, task]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.title?.trim()) {
      setErrors({ title: 'Task title is required' });
      return;
    }
    const payload = {
      title: form.title.trim(),
      description: form.description,
      priority: form.priority,
      assignee: form.assignee || null,
      dueDate: form.dueDate || null,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    };
    try {
      if (isEdit) {
        await updateTask({ id: task._id, ...payload }).unwrap();
        toast.success('Task updated');
      } else {
        await createTask({ project: projectId, ...payload }).unwrap();
        toast.success('Task created');
      }
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit task' : 'New task'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit} loading={creating || updating}>
            {isEdit ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        <Field label="Title" error={errors.title} required>
          <Input value={form.title || ''} error={errors.title} onChange={set('title')} placeholder="Implement login form" />
        </Field>
        <Field label="Description">
          <Textarea value={form.description || ''} onChange={set('description')} placeholder="Details, acceptance criteria..." />
        </Field>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Field label="Assignee">
            <Select value={form.assignee || ''} onChange={set('assignee')}>
              <option value="">— Unassigned —</option>
              {members.map((m) => {
                const u = m.user || m;
                return (
                  <option key={u._id} value={u._id}>
                    {u.name}
                  </option>
                );
              })}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={form.priority || 'medium'} onChange={set('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Field label="Due date">
            <Input type="date" value={form.dueDate || ''} onChange={set('dueDate')} />
          </Field>
          <Field label="Tags" hint="Comma separated">
            <Input value={form.tags || ''} onChange={set('tags')} placeholder="frontend, urgent" />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

export default TaskFormModal;
