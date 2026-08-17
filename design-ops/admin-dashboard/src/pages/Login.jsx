import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { api } from '../api/client.js';

export default function Login() {
  const [email, setEmail]     = useState('');
  const [name, setName]       = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const { login }             = useAuth();
  const navigate              = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.login({ email: email.trim(), name: name.trim() });
      if (!res.user?.isAdmin) {
        setError('This account does not have admin access.');
        return;
      }
      login(res.token, res.user);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-accent/20 border border-accent/30 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck size={20} className="text-accent" />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">Admin Console</h1>
          <p className="text-muted text-sm mt-1">Design Ops — Admin access only</p>
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Name</label>
              <input
                type="text"
                placeholder="Admin name"
                value={name}
                onChange={e => setName(e.target.value)}
                className="input w-full"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Admin email</label>
              <input
                type="email"
                placeholder="admin@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="input w-full"
                required
              />
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
