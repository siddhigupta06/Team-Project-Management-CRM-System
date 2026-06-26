import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../../components/ui/Modal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, Input, Textarea, Select } from '../../components/ui/Field.jsx';
import { getErrorMessage } from '../../lib/getErrorMessage.js';
import { useCreateClientMutation, useUpdateClientMutation } from './clientsApi.js';

const EMPTY = { name: '', company: '', email: '', phone: '', status: 'lead', dealValue: '', notes: '' };

export function ClientFormModal({ open, onClose, client }) {
  const isEdit = Boolean(client);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [createClient, { isLoading: creating }] = useCreateClientMutation();
  const [updateClient, { isLoading: updating }] = useUpdateClientMutation();

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(
        client
          ? {
              name: client.name || '',
              company: client.company || '',
              email: client.email || '',
              phone: client.phone || '',
              status: client.status || 'lead',
              dealValue: client.dealValue ?? '',
              notes: client.notes || '',
            }
          : EMPTY
      );
    }
  }, [open, client]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.name.trim()) err.name = 'Client name is required';
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) err.email = 'Invalid email';
    setErrors(err);
    if (Object.keys(err).length) return;

    const payload = { ...form, dealValue: form.dealValue === '' ? 0 : Number(form.dealValue) };
    try {
      if (isEdit) {
        await updateClient({ id: client._id, ...payload }).unwrap();
        toast.success('Client updated');
      } else {
        await createClient(payload).unwrap();
        toast.success('Client created');
      }
      onClose();
    } catch (e2) {
      toast.error(getErrorMessage(e2));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit client' : 'New client'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={onSubmit} loading={creating || updating}>
            {isEdit ? 'Save changes' : 'Create client'}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Field label="Name" error={errors.name} required>
            <Input value={form.name} error={errors.name} onChange={set('name')} placeholder="Jane Cooper" />
          </Field>
          <Field label="Company">
            <Input value={form.company} onChange={set('company')} placeholder="Acme Inc." />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Field label="Email" error={errors.email}>
            <Input type="email" value={form.email} error={errors.email} onChange={set('email')} placeholder="jane@acme.com" />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={set('phone')} placeholder="+1 555 0100" />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Field label="Status">
            <Select value={form.status} onChange={set('status')}>
              <option value="lead">Lead</option>
              <option value="prospect">Prospect</option>
              <option value="customer">Customer</option>
            </Select>
          </Field>
          <Field label="Deal value ($)">
            <Input type="number" min="0" value={form.dealValue} onChange={set('dealValue')} placeholder="0" />
          </Field>
        </div>
        <Field label="Notes">
          <Textarea value={form.notes} onChange={set('notes')} placeholder="Context, requirements, next steps..." />
        </Field>
      </form>
    </Modal>
  );
}

export default ClientFormModal;
