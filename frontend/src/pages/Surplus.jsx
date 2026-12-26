import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Surplus = () => {
  const [listings, setListings] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState('');
  const { user } = useAuth();

  const loadListings = useCallback(() => {
    return api.get('/surplus')
      .then((res) => setListings(res.data.data.listings))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load surplus listings'));
  }, []);

  const loadReservations = useCallback(() => {
    if (!user) { setReservations([]); return Promise.resolve(); }
    return api.get('/reservations')
      .then((res) => setReservations(res.data.data.reservations))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadListings(), loadReservations()]).finally(() => setLoading(false));
  }, [loadListings, loadReservations]);

  const reserve = async (listingId) => {
    setActionError('');
    setBusy(listingId);
    try {
      await api.post('/surplus/reserve', { listingId, quantity: 1 });
      await Promise.all([loadListings(), loadReservations()]);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to reserve listing');
    } finally {
      setBusy('');
    }
  };

  const changeReservation = async (id, action) => {
    setActionError('');
    setBusy(id);
    try {
      await api.patch(`/reservations/${id}/${action}`, {});
      await Promise.all([loadListings(), loadReservations()]);
    } catch (err) {
      setActionError(err.response?.data?.message || `Failed to ${action} reservation`);
    } finally {
      setBusy('');
    }
  };

  if (error) return <div className="max-w-4xl mx-auto px-4 py-12 text-red-600">{error}</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Surplus Marketplace</h1>
      {actionError && <p className="text-red-600 mb-4">{actionError}</p>}
      <h2 className="text-xl mb-4">Listings</h2>
      {loading && <p className="text-gray-600">Loading listings...</p>}
      {!loading && listings.length === 0 && <p className="text-gray-600">No surplus listings available right now.</p>}
      {listings.map((l) => {
        const remaining = l.availableQuantity - l.reservedQuantity - l.collectedQuantity;
        return (
          <div key={l._id} className="bg-white border rounded p-4 mb-4 shadow-sm">
            <h3 className="font-semibold text-lg">{l.title}</h3>
            {l.description && <p className="text-gray-600 text-sm">{l.description}</p>}
            <p className="text-green-700 font-semibold mt-1">${l.discountedPrice} <span className="text-gray-500 line-through font-normal">${l.originalPrice}</span> ({l.discountPercentage}% off)</p>
            <p className="text-gray-600">Available: {remaining}</p>
            <p className="text-gray-600 text-sm">Pickup: {new Date(l.pickupStart).toLocaleString()} to {new Date(l.pickupEnd).toLocaleString()}</p>
            {user?.role === 'customer' && (
              <button
                onClick={() => reserve(l._id)}
                disabled={remaining < 1 || busy === l._id}
                className="bg-green-600 text-white px-3 py-1 rounded mt-2 disabled:bg-gray-400"
              >
                {busy === l._id ? 'Reserving...' : 'Reserve 1'}
              </button>
            )}
            {!user && <p className="text-sm mt-2"><Link to="/login" className="text-green-700 underline">Login</Link> to reserve.</p>}
          </div>
        );
      })}
      <h2 className="text-xl mt-8 mb-4">Reservations</h2>
      {user && reservations.length === 0 && <p className="text-gray-600">No reservations yet.</p>}
      {!user && <p className="text-gray-600">Login to view your reservations.</p>}
      {reservations.map((r) => (
        <div key={r._id} className="bg-white border rounded p-4 mb-2 shadow-sm">
          <p>Reservation #{r._id.slice(-6)} &mdash; <span className="capitalize">{r.status}</span> &mdash; qty {r.quantity} &mdash; ${r.price}</p>
          {r.pickupInfo && <p className="text-sm text-gray-600">{r.pickupInfo}</p>}
          {user?.role === 'customer' && r.status === 'confirmed' && (
            <button onClick={() => changeReservation(r._id, 'cancel')} disabled={busy === r._id} className="bg-red-600 text-white px-3 py-1 rounded mt-2">Cancel</button>
          )}
          {['owner', 'admin'].includes(user?.role) && r.status === 'confirmed' && (
            <button onClick={() => changeReservation(r._id, 'collect')} disabled={busy === r._id} className="bg-green-600 text-white px-3 py-1 rounded mt-2">Mark collected</button>
          )}
        </div>
      ))}
    </div>
  );
};

export default Surplus;
