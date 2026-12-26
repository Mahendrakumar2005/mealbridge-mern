import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';

const AdminDashboard = () => {
  const [data, setData] = useState({ users: [], restaurants: [], orders: [], reservations: [], listings: [], stats: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    return Promise.all([
      api.get('/admin/users'),
      api.get('/admin/restaurants'),
      api.get('/admin/orders'),
      api.get('/admin/reservations'),
      api.get('/surplus', { params: { status: 'active' } }),
      api.get('/analytics/stats'),
    ])
      .then(([users, restaurants, orders, reservations, listings, stats]) => {
        setData({
          users: users.data.data.users,
          restaurants: restaurants.data.data.restaurants,
          orders: orders.data.data.orders,
          reservations: reservations.data.data.reservations,
          listings: listings.data.data.listings,
          stats: stats.data.data.stats,
        });
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load admin data'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const runAction = async (fn) => {
    setError('');
    setMessage('');
    try {
      await fn();
      setMessage('Updated.');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      {error && <p className="text-red-600">{error}</p>}
      {message && <p className="text-green-700">{message}</p>}
      {loading && <p className="text-gray-600">Loading...</p>}

      {data.stats && (
        <section className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Object.entries(data.stats).map(([key, value]) => (
            <div key={key} className="bg-white border rounded p-4 shadow-sm">
              <p className="text-sm text-gray-600 capitalize">{key}</p>
              <p className="text-2xl font-bold text-green-700">{value}</p>
            </div>
          ))}
        </section>
      )}

      <section className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Restaurants ({data.restaurants.length})</h2>
        {data.restaurants.map((r) => (
          <div key={r._id} className="border-b py-2 flex flex-wrap justify-between items-center gap-2">
            <span>{r.name} <span className="text-sm text-gray-500">({r.approvalStatus})</span></span>
            <div className="space-x-2">
              {r.approvalStatus !== 'approved' && (
                <button onClick={() => runAction(() => api.patch(`/restaurants/${r._id}/approve`, {}))} className="bg-green-600 text-white px-3 py-1 rounded text-sm">Approve</button>
              )}
              {r.approvalStatus !== 'rejected' && (
                <button onClick={() => runAction(() => api.patch(`/restaurants/${r._id}/reject`, {}))} className="bg-red-600 text-white px-3 py-1 rounded text-sm">Reject</button>
              )}
            </div>
          </div>
        ))}
      </section>

      <section className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Users ({data.users.length})</h2>
        {data.users.map((u) => (
          <div key={u._id} className="border-b py-2 flex flex-wrap justify-between items-center gap-2">
            <span>{u.name} ({u.email}) &mdash; <span className="capitalize">{u.role}</span> / {u.status}</span>
            <button
              onClick={() => runAction(() => api.patch(`/admin/users/${u._id}/status`, { status: u.status === 'active' ? 'suspended' : 'active' }))}
              className="bg-gray-700 text-white px-3 py-1 rounded text-sm"
            >
              {u.status === 'active' ? 'Suspend' : 'Activate'}
            </button>
          </div>
        ))}
      </section>

      <section className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Surplus Listings ({data.listings.length})</h2>
        {data.listings.map((l) => (
          <div key={l._id} className="border-b py-2 flex flex-wrap justify-between items-center gap-2">
            <span>{l.title} &mdash; {l.status}</span>
            <button onClick={() => runAction(() => api.patch(`/admin/listings/${l._id}/status`, { status: l.status === 'active' ? 'paused' : 'active' }))} className="bg-gray-700 text-white px-3 py-1 rounded text-sm">
              {l.status === 'active' ? 'Pause' : 'Activate'}
            </button>
          </div>
        ))}
      </section>

      <section className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Orders ({data.orders.length}) &amp; Reservations ({data.reservations.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <ul>
            {data.orders.map((o) => <li key={o._id} className="border-b py-1 capitalize">Order #{o._id.slice(-6)} &mdash; {o.status}</li>)}
          </ul>
          <ul>
            {data.reservations.map((r) => <li key={r._id} className="border-b py-1 capitalize">Reservation #{r._id.slice(-6)} &mdash; {r.status}</li>)}
          </ul>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
