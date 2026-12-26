import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const Orders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    api.get('/orders').then((res) => setOrders(res.data.data.orders));
  }, []);
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Orders</h1>
      {orders.map((o) => (
        <div key={o._id} className="border rounded p-4 mb-4">
          <p>Order {o._id}</p>
          <p>Status: {o.status}</p>
        </div>
      ))}
    </div>
  );
};

export default Orders;
