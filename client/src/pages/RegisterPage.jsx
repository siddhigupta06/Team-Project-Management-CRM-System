import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { useRegisterMutation } from '../features/auth/authApi.js';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { Field, Input } from '../components/ui/Field.jsx';
import { Button } from '../components/ui/Button.jsx';
import { getErrorMessage } from '../lib/getErrorMessage.js';
import { AuthShell } from '../components/layout/AuthShell.jsx';

export default function RegisterPage() {
  const user = useSelector(selectCurrentUser);
  const [register, { isLoading }] = useRegisterMutation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});

  if (user) return <Navigate to="/" replace />;

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    else if (!/[a-z]/.test(form.password) || !/[A-Z]/.test(form.password) || !/[0-9]/.test(form.password))
      e.password = 'Use upper & lower case letters and a number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    try {
      await register(form).unwrap();
      toast.success('Account created!');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="The first account created becomes the workspace Admin.">
      <form onSubmit={onSubmit} noValidate>
        <Field label="Full name" error={errors.name} required>
          <Input
            placeholder="Jane Doe"
            value={form.name}
            error={errors.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </Field>
        <Field label="Email" error={errors.email} required>
          <Input
            type="email"
            placeholder="you@company.com"
            value={form.email}
            error={errors.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Password" error={errors.password} required hint="Min 8 chars, with upper/lowercase & a number.">
          <Input
            type="password"
            placeholder="••••••••"
            value={form.password}
            error={errors.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <Button type="submit" className="w-full" loading={isLoading}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
