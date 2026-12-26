import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Surplus = () => {
  const [listings, setListings] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [error, setError] = useState('');
  const { user, token } = useAuth();

  useEffect(() => {
    api.get('/surplus')
      .then((res) => setListings(res.data.data.listings))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load surplus listings'));
    api.get('/reservations')
      .then((res) => setReservations(res.data.data.reservations))
      .catch(() => {});
  }, []);

  const reserve = async (listingId) => {
    try {
      await api.post('/surplus/reserve', { listingId, quantity: 1 });
      const res = await api.get('/surplus');
      setListings(res.data.data.listings);
    } catch (err) {
      console.error(err);
    }
  };

  const cancel = async (id) => {
    try {
      await api.patch(`/reservations/${id}/cancel`, {});
      const res = await api.get('/reservations');
      setReservations(res.data.data.reservations);
    } catch (err) {
      console.error(err);
    }
  };

  const collect = async (id) => {
    try {
      await api.patch(`/reservations/${id}/collect`, {});
      const res = await api.get('/reservations');
      setReservations(res.data.data.reservations);
    } catch (err) {
      console.error(err);
    }
  };

  if (error) return <div className="max-w-4xl mx-auto px-4 py-12 text-red-600">{error}</div>;
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Surplus Marketplace</h1>
      <h2 className="text-xl mb-4">Listings</h2>
      {listings.map((l) => {
        const remaining = l.availableQuantity - l.reservedQuantity - l.collectedQuantity;
        return (
          <div key={l._id} className="border rounded p-4 mb-4">
            <h3>{l.title}</h3>
            <p>${l.discountedPrice} (was $l.originalPrice)</p>
            <p>Available: {remaining}</p>
            <p>Pickup: {new Date(l.pickupStart).toLocaleString()} to {new Date(l.pickupEnd).toLocaleString()}</p>
            {user?.role === 'customer' && (
              <button
                onClick={() => reserve(l._id)}
                disabled={remaining < 1}
                className="bg-green-600 text-white px-3 py-1 rounded mt-2"
              >
                Reserve 1
              </button>
            )}
          </div>
        );
      })}
      <h2 className="text-xl mt-8 mb-4">Reservations</h2>
      {reservations.map((r) => (
        <div key={r._id} className="border rounded p-4 mb-2">
          <p>Reservation {r._id} — {r.status} — qty {r.quantity}</p>
          {user?.role === 'customer' && r.status === 'confirmed' && (
            <button onClick={() => cancel(r._id)} className="bg-red-600 text-white px-3 py-1 rounded mt-2">Cancel</button>
          )}
          {user?.role === 'owner' && r.status === 'confirmed' && (
            <button onClick={() => collect(r._id)} className="bg-green-600 text-white px-3 py-1 rounded mt-2">Collect</button>
          )}
        </div>
      ))}
    </div>
  );
};

export default Surplus;
