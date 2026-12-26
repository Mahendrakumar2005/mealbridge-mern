import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold mb-6">Login</h1>
      <form onSubmit={handleSubmit} className="bg-white border rounded p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-sm font-medium">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 border rounded px-3 py-2 w-full" required />
        </div>
        <div>
          <label className="block text-sm font-medium">Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 border rounded px-3 py-2 w-full" required />
        </div>
        {error && <p className="text-red-600">{error}</p>}
        <button type="submit" disabled={submitting} className="bg-green-600 text-white px-4 py-2 rounded w-full disabled:bg-gray-400">{submitting ? 'Logging in...' : 'Login'}</button>
      </form>
      <p className="mt-4 text-sm">Don't have an account? <Link to="/register" className="text-green-700">Register</Link></p>
    </div>
  );
};

export default Login;
