import { useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Search, Users } from 'lucide-react';
import { useGetUsersQuery, useUpdateUserRoleMutation, useSetUserActiveMutation } from '../features/users/usersApi.js';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { Input, Select } from '../components/ui/Field.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { ROLES, ROLE_STYLES } from '../lib/constants.js';
import { getErrorMessage } from '../lib/getErrorMessage.js';

export default function TeamPage() {
  const me = useSelector(selectCurrentUser);
  const isAdmin = me?.role === ROLES.ADMIN;

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);

  const { data, isLoading } = useGetUsersQuery({ page, limit: 12, search: debouncedSearch });
  const [updateRole] = useUpdateUserRoleMutation();
  const [setActive] = useSetUserActiveMutation();

  const users = data?.data || [];

  const changeRole = async (id, role) => {
    try {
      await updateRole({ id, role }).unwrap();
      toast.success('Role updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleActive = async (id, isActive) => {
    try {
      await setActive({ id, isActive }).unwrap();
      toast.success(isActive ? 'User activated' : 'User deactivated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Team" subtitle="Everyone in your workspace." />

      <div className="relative mb-4 max-w-md">
        <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
        <Input
          placeholder="Search team members..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20 text-slate-300"><Spinner size={8} /></div>
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No team members found" />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Member</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Status</th>
                {isAdmin && <th className="px-4 py-3 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {users.map((u) => {
                const isSelf = u._id === me?.id;
                return (
                  <tr key={u._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar user={u} size="sm" />
                        <div>
                          <p className="font-medium text-slate-700">
                            {u.name} {isSelf && <span className="text-xs text-slate-400">(you)</span>}
                          </p>
                          <p className="text-xs text-slate-400">{u.title || u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={ROLE_STYLES[u.role]}>{u.role}</Badge>
                    </td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      <Badge className={u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        {isSelf ? (
                          <span className="text-xs text-slate-300">—</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Select
                              value={u.role}
                              onChange={(e) => changeRole(u._id, e.target.value)}
                              className="w-32 py-1 text-xs"
                            >
                              <option value="admin">Admin</option>
                              <option value="manager">Manager</option>
                              <option value="developer">Developer</option>
                            </Select>
                            <button
                              onClick={() => toggleActive(u._id, !u.isActive)}
                              className="text-xs font-medium text-slate-500 hover:text-slate-700"
                            >
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination meta={data?.meta} page={page} onPageChange={setPage} />
    </div>
  );
}
