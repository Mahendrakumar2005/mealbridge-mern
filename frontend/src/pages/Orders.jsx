import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const load = () => {
    setLoading(true);
    api.get('/orders')
      .then((res) => setOrders(res.data.data.orders))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load orders'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    setActionError('');
    try {
      await api.patch(`/orders/${id}/cancel`, {});
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to cancel order');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Orders</h1>
      {loading && <p className="text-gray-600">Loading orders...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {actionError && <p className="text-red-600">{actionError}</p>}
      {!loading && !error && orders.length === 0 && <p className="text-gray-600">No orders yet. <Link to="/restaurants" className="text-green-700 underline">Browse restaurants</Link></p>}
      {orders.map((o) => (
        <div key={o._id} className="bg-white border rounded p-4 mb-4 shadow-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <p className="font-semibold">Order #{o._id.slice(-6)}</p>
            <p className="text-sm">Status: <span className="font-semibold capitalize">{o.status}</span></p>
          </div>
          <p className="text-gray-600 mt-1">Total: ${o.total}</p>
          {Array.isArray(o.items) && (
            <ul className="text-sm text-gray-600 mt-2">
              {o.items.map((item, idx) => <li key={idx}>{item.quantity} x {item.name} (${item.price})</li>)}
            </ul>
          )}
          {o.status === 'pending' && (
            <button onClick={() => cancel(o._id)} className="bg-red-600 text-white px-3 py-1 rounded mt-3 text-sm">Cancel order</button>
          )}
        </div>
      ))}
    </div>
  );
};

export default Orders;
