import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import api from '../api/axios';

const Checkout = () => {
  const { items, clear } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const restaurantIds = [...new Set(items.map((i) => i.restaurantId).filter(Boolean))];

  const handleCheckout = async () => {
    if (items.length === 0) return;
    if (restaurantIds.length !== 1) {
      setError('All items must belong to the same restaurant.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.post('/orders', {
        restaurantId: restaurantIds[0],
        items: items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
      });
      clear();
      navigate('/orders');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Checkout</h1>
      {items.length === 0 ? <p className="text-gray-600">Your cart is empty.</p> : (
        <div className="bg-white border rounded p-6 shadow-sm">
          <ul className="mb-4">
            {items.map((i) => <li key={i.menuItemId}>{i.quantity} x {i.name} - ${i.price * i.quantity}</li>)}
          </ul>
          <p className="text-xl font-semibold">Total: ${total}</p>
          {restaurantIds.length !== 1 && <p className="text-red-600 mt-2">All items must belong to the same restaurant.</p>}
          {error && <p className="text-red-600 mt-2">{error}</p>}
          <button onClick={handleCheckout} disabled={submitting || restaurantIds.length !== 1} className="bg-green-600 text-white px-4 py-2 rounded mt-4 disabled:bg-gray-400">
            {submitting ? 'Placing order...' : 'Place Order'}
          </button>
        </div>
      )}
    </div>
  );
};

export default Checkout;
