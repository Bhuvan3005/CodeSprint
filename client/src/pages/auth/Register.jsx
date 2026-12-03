import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from './AuthShell';
import { authApi } from '../../services';
import { Field, Spinner } from '../../components/common/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { COLLEGES } from '../../utils/format';

import Button from '../../components/common/Button';
const thisYear = new Date().getFullYear();
const years = Array.from({ length: 8 }, (_, i) => thisYear - 1 + i);

export default function Register() {
  const { setUser } = useAuth();
  const [search] = useSearchParams();
  const google = search.get('google') === '1';
  const toast = useToast();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', college: '', graduationYear: thisYear + 2, leetcodeUsername: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      const { user } = await authApi.googleRegister({ ...form, graduationYear: Number(form.graduationYear) });
      setUser(user);
      toast.success('Account created. Let’s start sprinting!');
      nav('/dashboard', { replace: true });
    } catch (err) {
      const fields = {};
      (err.details || []).forEach((d) => { fields[d.field] = d.message; });
      setErrors(Object.keys(fields).length ? fields : { form: err.message });
    } finally { setBusy(false); }
  };

  if (!google) return <Navigate to="/login" replace />;

  return (
    <AuthShell title="Complete your profile" subtitle="Add your college, graduation year and LeetCode username."
      footer={<>Already registered? <Link to="/login" className="font-semibold text-brand-400 hover:underline">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.name}><input className="input" required autoComplete="name" value={form.name} onChange={set('name')} /></Field>
        <Field label="College" error={errors.college}>
          <select className="input" required value={form.college} onChange={set('college')}>
            <option value="" disabled>Select your college</option>
            {COLLEGES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Graduation year" error={errors.graduationYear}>
            <select className="input" value={form.graduationYear} onChange={set('graduationYear')}>{years.map((y) => <option key={y}>{y}</option>)}</select>
          </Field>
          <Field label="LeetCode username" error={errors.leetcodeUsername}><input className="input" required placeholder="e.g. neal_wu" value={form.leetcodeUsername} onChange={set('leetcodeUsername')} /></Field>
        </div>
        <p className="text-xs text-slate-500">Your solves are verified against your public LeetCode profile, so the username must be correct and your submissions public.</p>
        {errors.form && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300" role="alert">{errors.form}</p>}
        <Button variant="primary" className="w-full" disabled={busy}>{busy && <Spinner />}Finish setup</Button>
      </form>
    </AuthShell>
  );
}
