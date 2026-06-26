import { useState } from 'react';
import toast from 'react-hot-toast';
import { UserPlus, X } from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Select } from '../../components/ui/Field.jsx';
import { getErrorMessage } from '../../lib/getErrorMessage.js';
import { useGetUsersQuery } from '../users/usersApi.js';
import { useAddProjectMemberMutation, useRemoveProjectMemberMutation } from './projectsApi.js';
import { ROLE_STYLES } from '../../lib/constants.js';

export function ProjectMembers({ project, canManage }) {
  const [selected, setSelected] = useState('');
  const { data: usersData } = useGetUsersQuery({ limit: 100, active: 'true' }, { skip: !canManage });
  const [addMember, { isLoading: adding }] = useAddProjectMemberMutation();
  const [removeMember] = useRemoveProjectMemberMutation();

  const memberIds = new Set((project.members || []).map((m) => (m.user?._id || m.user)?.toString()));
  const candidates = (usersData?.data || []).filter((u) => !memberIds.has(u._id));

  const handleAdd = async () => {
    if (!selected) return;
    try {
      await addMember({ id: project._id, userId: selected }).unwrap();
      toast.success('Member added');
      setSelected('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleRemove = async (userId) => {
    try {
      await removeMember({ id: project._id, userId }).unwrap();
      toast.success('Member removed');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="card p-5">
      <h3 className="mb-3 text-sm font-semibold text-slate-700">Team members ({project.members?.length || 0})</h3>

      {canManage && (
        <div className="mb-4 flex gap-2">
          <Select value={selected} onChange={(e) => setSelected(e.target.value)} className="flex-1">
            <option value="">Add a member...</option>
            {candidates.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name} ({u.role})
              </option>
            ))}
          </Select>
          <Button onClick={handleAdd} loading={adding} disabled={!selected}>
            <UserPlus size={16} />
          </Button>
        </div>
      )}

      <ul className="space-y-2">
        {(project.members || []).map((m) => {
          const u = m.user || {};
          const isOwner = (project.owner?._id || project.owner)?.toString() === u._id;
          return (
            <li key={u._id} className="flex items-center justify-between rounded-lg p-1.5 hover:bg-slate-50">
              <div className="flex items-center gap-2.5">
                <Avatar user={u} size="sm" />
                <div>
                  <p className="text-sm font-medium text-slate-700">{u.name}</p>
                  <p className="text-xs text-slate-400">{u.title || u.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {m.role === 'lead' && <Badge className="bg-brand-100 text-brand-700">Lead</Badge>}
                <Badge className={ROLE_STYLES[u.role]}>{u.role}</Badge>
                {canManage && !isOwner && (
                  <button
                    onClick={() => handleRemove(u._id)}
                    className="rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-500"
                    title="Remove member"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default ProjectMembers;
