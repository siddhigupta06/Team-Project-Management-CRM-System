import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { useUpdateProfileMutation } from '../features/users/usersApi.js';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { getErrorMessage } from '../lib/getErrorMessage.js';
import { ROLE_STYLES } from '../lib/constants.js';

const COLORS = ['#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#10b981'];

export default function ProfilePage() {
  const user = useSelector(selectCurrentUser);
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const [form, setForm] = useState({ name: '', title: '', avatarColor: '#6366f1' });

  useEffect(() => {
    if (user) setForm({ name: user.name || '', title: user.title || '', avatarColor: user.avatarColor || '#6366f1' });
  }, [user]);

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(form).unwrap();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Profile & Settings" subtitle="Manage how you appear across the workspace." />

      <div className="card p-6">
        <div className="mb-6 flex items-center gap-4">
          <Avatar user={{ ...user, ...form }} size="lg" />
          <div>
            <p className="text-lg font-semibold text-slate-800">{form.name || user?.name}</p>
            <p className="text-sm text-slate-400">{user?.email}</p>
            <Badge className={`${ROLE_STYLES[user?.role]} mt-1`}>{user?.role}</Badge>
          </div>
        </div>

        <form onSubmit={onSubmit}>
          <Field label="Full name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Job title">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Frontend Engineer" />
          </Field>
          <Field label="Avatar color">
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setForm({ ...form, avatarColor: c })}
                  className={`h-8 w-8 rounded-full ring-2 ring-offset-2 transition ${
                    form.avatarColor === c ? 'ring-slate-700' : 'ring-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select ${c}`}
                />
              ))}
            </div>
          </Field>
          <div className="mt-2 flex justify-end">
            <Button type="submit" loading={isLoading}>Save changes</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
