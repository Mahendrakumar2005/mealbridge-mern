import { useEffect, useState } from 'react';
import api from '../api/axios';

const AdminDashboard = () => {
  const [data, setData] = useState({ users: [], restaurants: [], orders: [], reservations: [] });
  useEffect(() => {
    Promise.all([
      api.get('/admin/users'),
      api.get('/admin/restaurants'),
      api.get('/admin/orders'),
      api.get('/admin/reservations'),
    ])
      .then(([users, restaurants, orders, reservations]) => {
        setData({
          users: users.data.data.users,
          restaurants: restaurants.data.data.restaurants,
          orders: orders.data.data.orders,
          reservations: reservations.data.data.reservations,
        });
      })
      .catch(() => {});
  }, []);
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
      <p>Users: {data.users.length}</p>
      <p>Restaurants: {data.restaurants.length}</p>
      <p>Orders: {data.orders.length}</p>
      <p>Reservations: {data.reservations.length}</p>
    </div>
  );
};

export default AdminDashboard;
