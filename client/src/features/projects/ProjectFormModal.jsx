import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../components/ui/Modal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input, Textarea, Select } from '../../components/ui/Field.jsx';
import { getErrorMessage } from '../../lib/getErrorMessage.js';
import { useCreateProjectMutation, useUpdateProjectMutation } from './projectsApi.js';
import { useGetClientsQuery } from '../clients/clientsApi.js';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../auth/authSlice.js';
import { ROLES } from '../../lib/constants.js';

const EMPTY = { name: '', key: '', description: '', status: 'planning', priority: 'medium', client: '', dueDate: '' };

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export function ProjectFormModal({ open, onClose, project }) {
  const isEdit = Boolean(project);
  const user = useSelector(selectCurrentUser);
  const canSeeClients = user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER;

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [createProject, { isLoading: creating }] = useCreateProjectMutation();
  const [updateProject, { isLoading: updating }] = useUpdateProjectMutation();
  const { data: clientsData } = useGetClientsQuery({ limit: 100 }, { skip: !canSeeClients });

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(
        project
          ? {
              name: project.name || '',
              key: project.key || '',
              description: project.description || '',
              status: project.status || 'planning',
              priority: project.priority || 'medium',
              client: project.client?._id || project.client || '',
              dueDate: toDateInput(project.dueDate),
            }
          : EMPTY
      );
    }
  }, [open, project]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: 'Project name is required' });
      return;
    }
    const payload = {
      ...form,
      key: form.key || undefined,
      client: form.client || null,
      dueDate: form.dueDate || null,
    };
    try {
      if (isEdit) {
        await updateProject({ id: project._id, ...payload }).unwrap();
        toast.success('Project updated');
      } else {
        await createProject(payload).unwrap();
        toast.success('Project created');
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
      title={isEdit ? 'Edit project' : 'New project'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit} loading={creating || updating}>
            {isEdit ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-3">
          <Field label="Name" error={errors.name} required className="sm:col-span-2">
            <Input value={form.name} error={errors.name} onChange={set('name')} placeholder="Website redesign" />
          </Field>
          <Field label="Key" hint="e.g. WEB">
            <Input value={form.key} onChange={set('key')} placeholder="WEB" maxLength={10} />
          </Field>
        </div>

        <Field label="Description">
          <Textarea value={form.description} onChange={set('description')} placeholder="What is this project about?" />
        </Field>

        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Field label="Status">
            <Select value={form.status} onChange={set('status')}>
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on_hold">On hold</option>
              <option value="completed">Completed</option>
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={form.priority} onChange={set('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          {canSeeClients && (
            <Field label="Client">
              <Select value={form.client} onChange={set('client')}>
                <option value="">— None —</option>
                {(clientsData?.data || []).map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.company ? `${c.name} · ${c.company}` : c.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Due date">
            <Input type="date" value={form.dueDate} onChange={set('dueDate')} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

export default ProjectFormModal;
