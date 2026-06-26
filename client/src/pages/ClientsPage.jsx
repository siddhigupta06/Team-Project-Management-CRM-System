import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Contact, Mail, Phone, Building2 } from 'lucide-react';
import { useGetClientsQuery } from '../features/clients/clientsApi.js';
import { ClientFormModal } from '../features/clients/ClientFormModal.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { Input, Select } from '../components/ui/Field.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { CLIENT_STATUS_STYLES } from '../lib/constants.js';

export default function ClientsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading, isFetching } = useGetClientsQuery({ page, limit: 12, search: debouncedSearch, status });
  const clients = data?.data || [];

  return (
    <div>
      <PageHeader
        title="Clients (CRM)"
        subtitle="Manage your leads, prospects and customers."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={16} /> New client
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <Input
            placeholder="Search clients..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="sm:w-48">
          <option value="">All statuses</option>
          <option value="lead">Lead</option>
          <option value="prospect">Prospect</option>
          <option value="customer">Customer</option>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20 text-slate-300"><Spinner size={8} /></div>
      ) : clients.length === 0 ? (
        <EmptyState
          icon={Contact}
          title="No clients yet"
          description="Add your first client to start tracking your pipeline."
          action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> New client</Button>}
        />
      ) : (
        <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 ${isFetching ? 'opacity-60' : ''}`}>
          {clients.map((c) => (
            <Link key={c._id} to={`/clients/${c._id}`} className="card p-5 transition hover:shadow-md hover:ring-1 hover:ring-brand-200">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-800">{c.name}</h3>
                  {c.company && (
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
                      <Building2 size={13} /> {c.company}
                    </p>
                  )}
                </div>
                <Badge className={CLIENT_STATUS_STYLES[c.status]}>{c.status}</Badge>
              </div>
              <div className="mt-3 space-y-1 text-sm text-slate-500">
                {c.email && <p className="flex items-center gap-2 truncate"><Mail size={13} /> {c.email}</p>}
                {c.phone && <p className="flex items-center gap-2"><Phone size={13} /> {c.phone}</p>}
              </div>
              <div className="mt-4 border-t border-slate-100 pt-3 text-sm">
                <span className="text-xs text-slate-400">Deal value</span>
                <p className="font-semibold text-slate-700">${Number(c.dealValue || 0).toLocaleString()}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} page={page} onPageChange={setPage} />
      <ClientFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
