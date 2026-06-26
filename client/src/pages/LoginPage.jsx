import { useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { useLoginMutation } from '../features/auth/authApi.js';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { Field, Input } from '../components/ui/Field.jsx';
import { Button } from '../components/ui/Button.jsx';
import { getErrorMessage } from '../lib/getErrorMessage.js';
import { AuthShell } from '../components/layout/AuthShell.jsx';

export default function LoginPage() {
  const user = useSelector(selectCurrentUser);
  const [login, { isLoading }] = useLoginMutation();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});

  if (user) return <Navigate to="/" replace />;

  const validate = () => {
    const e = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    try {
      await login(form).unwrap();
      toast.success('Welcome back!');
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Login failed'));
    }
  };

  return (
    <AuthShell title="Sign in to TeamCRM" subtitle="Manage projects, tasks and client relationships in one place.">
      <form onSubmit={onSubmit} noValidate>
        <Field label="Email" error={errors.email} required>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            error={errors.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Password" error={errors.password} required>
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={form.password}
            error={errors.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <Button type="submit" className="w-full" loading={isLoading}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
          Create one
        </Link>
      </p>

      <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
        <p className="font-medium text-slate-600">Demo accounts (after running the seed):</p>
        <p>admin@teamcrm.dev · manager@teamcrm.dev · dev1@teamcrm.dev</p>
        <p>Password: Password123!</p>
      </div>
    </AuthShell>
  );
}
