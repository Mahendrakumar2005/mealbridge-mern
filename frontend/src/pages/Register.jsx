import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await register({ name, email, password, role });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold mb-6">Register</h1>
      <form onSubmit={handleSubmit} className="bg-white border rounded p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-sm font-medium">Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 border rounded px-3 py-2 w-full" required />
        </div>
        <div>
          <label className="block text-sm font-medium">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 border rounded px-3 py-2 w-full" required />
        </div>
        <div>
          <label className="block text-sm font-medium">Password (min 6 characters)</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} className="mt-1 border rounded px-3 py-2 w-full" required />
        </div>
        <div>
          <label className="block text-sm font-medium">Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="mt-1 border rounded px-3 py-2 w-full">
            <option value="customer">Customer</option>
            <option value="owner">Restaurant Owner</option>
          </select>
        </div>
        {error && <p className="text-red-600">{error}</p>}
        <button type="submit" disabled={submitting} className="bg-green-600 text-white px-4 py-2 rounded w-full disabled:bg-gray-400">{submitting ? 'Registering...' : 'Register'}</button>
      </form>
      <p className="mt-4 text-sm">Already have an account? <Link to="/login" className="text-green-700">Login</Link></p>
    </div>
  );
};

export default Register;
