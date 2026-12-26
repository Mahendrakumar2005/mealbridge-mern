import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const Dashboard = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    api.get('/users/me').then((res) => setProfile(res.data.data.user));
    api.get('/orders').then((res) => setOrders(res.data.data.orders));
  }, []);
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      {profile && <p>Welcome, {profile.name}</p>}
      <h2 className="text-xl mt-8">Recent Orders</h2>
      {orders.map((o) => (
        <div key={o._id} className="border rounded p-4 mb-2">Order {o._id} — {o.status}</div>
      ))}
    </div>
  );
};

export default Dashboard;
