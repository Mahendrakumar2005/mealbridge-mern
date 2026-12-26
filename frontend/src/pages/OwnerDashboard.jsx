import { useEffect, useState } from 'react';
import api from '../api/axios';

const OwnerDashboard = () => {
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    api.get('/orders')
      .then((res) => setOrders(res.data.data.orders))
      .catch(() => {});
  }, []);
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Owner Dashboard</h1>
      <p>Orders assigned to you: {orders.length}</p>
      {orders.map((o) => (
        <div key={o._id} className="border rounded p-4 mb-2">Order {o._id} — {o.status}</div>
      ))}
    </div>
  );
};

export default OwnerDashboard;
