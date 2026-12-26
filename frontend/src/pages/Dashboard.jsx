import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/users/me')
      .then((res) => { setProfile(res.data.data.user); setName(res.data.data.user.name); })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load profile'));
    api.get('/orders')
      .then((res) => setOrders(res.data.data.orders))
      .catch(() => {});
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await api.patch('/users/me', { name });
      setProfile(res.data.data.user);
      setMessage('Profile updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {message && <p className="text-green-700 mb-4">{message}</p>}
      <div className="bg-white border rounded p-6 shadow-sm mb-8">
        <h2 className="text-xl font-semibold mb-4">Profile</h2>
        {profile ? (
          <>
            <p className="text-gray-600">Signed in as <strong>{profile.email}</strong> ({profile.role})</p>
            <form onSubmit={saveProfile} className="mt-4 flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium">Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1 border rounded px-3 py-2 w-full" />
              </div>
              <button type="submit" disabled={saving} className="bg-green-600 text-white px-4 py-2 rounded disabled:bg-gray-400">{saving ? 'Saving...' : 'Save'}</button>
            </form>
          </>
        ) : <p className="text-gray-600">Loading profile...</p>}
      </div>
      <div className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Recent Orders</h2>
        {orders.length === 0 ? <p className="text-gray-600">No orders yet. <Link to="/restaurants" className="text-green-700 underline">Browse restaurants</Link></p> : (
          orders.slice(0, 10).map((o) => (
            <div key={o._id} className="border-b py-2 flex justify-between">
              <span>Order #{o._id.slice(-6)}</span>
              <span className="capitalize">{o.status}</span>
            </div>
          ))
        )}
      </div>
      {user?.role !== 'customer' && <p className="mt-4"><Link to="/owner" className="text-green-700 underline">Go to Owner Dashboard</Link></p>}
    </div>
  );
};

export default Dashboard;
