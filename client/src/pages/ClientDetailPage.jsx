import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Pencil, Trash2, Phone, Mail, Calendar, StickyNote, Plus, Building2 } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import {
  useGetClientQuery,
  useUpdateClientMutation,
  useDeleteClientMutation,
  useAddInteractionMutation,
  useDeleteInteractionMutation,
} from '../features/clients/clientsApi.js';
import { ClientFormModal } from '../features/clients/ClientFormModal.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Field, Select, Input, Textarea } from '../components/ui/Field.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { getErrorMessage } from '../lib/getErrorMessage.js';
import { CLIENT_STATUS_STYLES, INTERACTION_TYPES } from '../lib/constants.js';

const TYPE_ICON = { call: Phone, email: Mail, meeting: Calendar, note: StickyNote };
const TYPE_COLOR = {
  call: 'bg-blue-100 text-blue-600',
  email: 'bg-purple-100 text-purple-600',
  meeting: 'bg-emerald-100 text-emerald-600',
  note: 'bg-amber-100 text-amber-600',
};

export default function ClientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, error } = useGetClientQuery(id);
  const client = data?.data?.client;
  const interactions = data?.data?.interactions || [];

  const [updateClient] = useUpdateClientMutation();
  const [deleteClient, { isLoading: deleting }] = useDeleteClientMutation();
  const [addInteraction, { isLoading: logging }] = useAddInteractionMutation();
  const [deleteInteraction] = useDeleteInteractionMutation();

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [form, setForm] = useState({ type: 'call', subject: '', notes: '' });

  if (isLoading) return <PageLoader />;
  if (error || !client)
    return <EmptyState title="Client not found" action={<Link to="/clients" className="btn-secondary">Back to clients</Link>} />;

  const changeStatus = async (status) => {
    try {
      await updateClient({ id, status }).unwrap();
      toast.success('Status updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteClient(id).unwrap();
      toast.success('Client deleted');
      navigate('/clients');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const logInteraction = async (e) => {
    e.preventDefault();
    try {
      await addInteraction({ id, ...form }).unwrap();
      toast.success('Interaction logged');
      setForm({ type: 'call', subject: '', notes: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const removeInteraction = async (interactionId) => {
    try {
      await deleteInteraction({ id, interactionId }).unwrap();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <Link to="/clients" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={16} /> Clients
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile */}
        <div className="lg:col-span-1">
          <div className="card p-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-xl font-bold text-slate-800">{client.name}</h1>
                {client.company && (
                  <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                    <Building2 size={14} /> {client.company}
                  </p>
                )}
              </div>
              <div className="flex gap-1">
                <button onClick={() => setEditOpen(true)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
                  <Pencil size={16} />
                </button>
                <button onClick={() => setConfirmDelete(true)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div className="mt-4">
              <Field label="Status">
                <Select value={client.status} onChange={(e) => changeStatus(e.target.value)}>
                  <option value="lead">Lead</option>
                  <option value="prospect">Prospect</option>
                  <option value="customer">Customer</option>
                </Select>
              </Field>
              <Badge className={`${CLIENT_STATUS_STYLES[client.status]} mt-1`}>{client.status}</Badge>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
              {client.email && <p className="flex items-center gap-2"><Mail size={14} className="text-slate-400" /> {client.email}</p>}
              {client.phone && <p className="flex items-center gap-2"><Phone size={14} className="text-slate-400" /> {client.phone}</p>}
              <p className="flex items-center justify-between">
                <span className="text-slate-400">Deal value</span>
                <span className="font-semibold text-slate-700">${Number(client.dealValue || 0).toLocaleString()}</span>
              </p>
              {client.lastContactedAt && (
                <p className="flex items-center justify-between">
                  <span className="text-slate-400">Last contact</span>
                  <span>{format(new Date(client.lastContactedAt), 'MMM d, yyyy')}</span>
                </p>
              )}
            </div>

            {client.notes && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="text-xs font-medium text-slate-400">Notes</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{client.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Interactions */}
        <div className="lg:col-span-2">
          <div className="card mb-4 p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Plus size={16} /> Log an interaction
            </h3>
            <form onSubmit={logInteraction}>
              <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                <Field label="Type">
                  <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    {INTERACTION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Subject">
                  <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Follow-up call" />
                </Field>
              </div>
              <Field label="Notes">
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="What was discussed?" />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" loading={logging}>Log interaction</Button>
              </div>
            </form>
          </div>

          <div className="card p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">Interaction timeline</h3>
            {interactions.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No interactions logged yet.</p>
            ) : (
              <ul className="space-y-4">
                {interactions.map((it) => {
                  const Icon = TYPE_ICON[it.type] || StickyNote;
                  return (
                    <li key={it._id} className="flex gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${TYPE_COLOR[it.type]}`}>
                        <Icon size={16} />
                      </span>
                      <div className="flex-1 border-b border-slate-50 pb-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium capitalize text-slate-700">
                            {it.type}
                            {it.subject ? ` · ${it.subject}` : ''}
                          </p>
                          <button
                            onClick={() => removeInteraction(it._id)}
                            className="text-slate-300 hover:text-red-500"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        {it.notes && <p className="mt-0.5 text-sm text-slate-600">{it.notes}</p>}
                        <p className="mt-1 text-xs text-slate-400">
                          {it.createdBy?.name} · {formatDistanceToNow(new Date(it.occurredAt), { addSuffix: true })}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      <ClientFormModal open={editOpen} onClose={() => setEditOpen(false)} client={client} />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete client?"
        message="This will permanently delete the client and all logged interactions."
      />
    </div>
  );
}
