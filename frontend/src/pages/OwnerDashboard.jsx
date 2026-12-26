import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';

const nextStatuses = { pending: ['accepted', 'rejected'], accepted: ['preparing'], preparing: ['ready'], ready: ['completed'] };

const OwnerDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [restaurantForm, setRestaurantForm] = useState({ name: '', address: '', cuisine: '', description: '' });
  const [menuForm, setMenuForm] = useState({ restaurantId: '', name: '', category: '', price: '' });
  const [listingForm, setListingForm] = useState({ restaurantId: '', title: '', originalPrice: '', discountedPrice: '', availableQuantity: '', pickupStart: '', pickupEnd: '' });

  const load = useCallback(() => {
    setLoading(true);
    return Promise.all([
      api.get('/orders'),
      api.get('/restaurants', { params: { limit: 100 } }),
      api.get('/menu'),
    ])
      .then(([ordersRes, restaurantsRes, menuRes]) => {
        setOrders(ordersRes.data.data.orders);
        setRestaurants(restaurantsRes.data.data.restaurants);
        setMenuItems(menuRes.data.data.items);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load owner data'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const runAction = async (fn, successMessage) => {
    setError('');
    setMessage('');
    try {
      await fn();
      if (successMessage) setMessage(successMessage);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    }
  };

  const createRestaurant = (e) => {
    e.preventDefault();
    runAction(() => api.post('/restaurants', restaurantForm).then(() => setRestaurantForm({ name: '', address: '', cuisine: '', description: '' })), 'Restaurant created and submitted for approval.');
  };

  const createMenuItem = (e) => {
    e.preventDefault();
    runAction(() => api.post('/menu', { ...menuForm, price: Number(menuForm.price) }).then(() => setMenuForm({ ...menuForm, name: '', category: '', price: '' })), 'Menu item created.');
  };

  const createListing = (e) => {
    e.preventDefault();
    runAction(() => api.post('/surplus', {
      restaurantId: listingForm.restaurantId,
      title: listingForm.title,
      originalPrice: Number(listingForm.originalPrice),
      discountedPrice: Number(listingForm.discountedPrice),
      availableQuantity: Number(listingForm.availableQuantity),
      pickupStart: new Date(listingForm.pickupStart).toISOString(),
      pickupEnd: new Date(listingForm.pickupEnd).toISOString(),
    }).then(() => setListingForm({ ...listingForm, title: '', originalPrice: '', discountedPrice: '', availableQuantity: '', pickupStart: '', pickupEnd: '' })), 'Surplus listing created.');
  };

  const selectOptions = <option value="">Select a restaurant</option>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-bold">Owner Dashboard</h1>
      {error && <p className="text-red-600">{error}</p>}
      {message && <p className="text-green-700">{message}</p>}
      {loading && <p className="text-gray-600">Loading...</p>}

      <section className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Orders ({orders.length})</h2>
        {!loading && orders.length === 0 && <p className="text-gray-600">No orders for your restaurants yet.</p>}
        {orders.map((o) => (
          <div key={o._id} className="border-b py-3 flex flex-wrap justify-between items-center gap-2">
            <div>
              <p className="font-semibold">Order #{o._id.slice(-6)} &mdash; <span className="capitalize">{o.status}</span></p>
              <p className="text-sm text-gray-600">Total: ${o.total}</p>
            </div>
            {nextStatuses[o.status]?.map((status) => (
              <button
                key={status}
                onClick={() => runAction(() => api.patch(`/orders/${o._id}/status`, { status }))}
                className="bg-green-600 text-white px-3 py-1 rounded text-sm capitalize"
              >
                {status}
              </button>
            ))}
          </div>
        ))}
      </section>

      <section className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Create a Restaurant</h2>
        <form onSubmit={createRestaurant} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input placeholder="Name" value={restaurantForm.name} onChange={(e) => setRestaurantForm({ ...restaurantForm, name: e.target.value })} required className="border rounded px-3 py-2" />
          <input placeholder="Cuisine" value={restaurantForm.cuisine} onChange={(e) => setRestaurantForm({ ...restaurantForm, cuisine: e.target.value })} required className="border rounded px-3 py-2" />
          <input placeholder="Address" value={restaurantForm.address} onChange={(e) => setRestaurantForm({ ...restaurantForm, address: e.target.value })} required className="border rounded px-3 py-2" />
          <input placeholder="Description" value={restaurantForm.description} onChange={(e) => setRestaurantForm({ ...restaurantForm, description: e.target.value })} className="border rounded px-3 py-2" />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded sm:col-span-2">Create Restaurant</button>
        </form>
        {restaurants.length > 0 && (
          <div className="mt-4 text-sm text-gray-600">
            <p>Your restaurants:</p>
            <ul>
              {restaurants.map((r) => <li key={r._id}>{r.name} ({r.approvalStatus})</li>)}
            </ul>
          </div>
        )}
      </section>

      <section className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Add Menu Item</h2>
        <form onSubmit={createMenuItem} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <select value={menuForm.restaurantId} onChange={(e) => setMenuForm({ ...menuForm, restaurantId: e.target.value })} required className="border rounded px-3 py-2 sm:col-span-2">
            {selectOptions}
            {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
          </select>
          <input placeholder="Item name" value={menuForm.name} onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })} required className="border rounded px-3 py-2" />
          <input placeholder="Category" value={menuForm.category} onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })} required className="border rounded px-3 py-2" />
          <input type="number" step="0.01" min="0" placeholder="Price" value={menuForm.price} onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })} required className="border rounded px-3 py-2" />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded">Add Menu Item</button>
        </form>
        {menuItems.length > 0 && <p className="text-sm text-gray-600 mt-3">Menu items: {menuItems.length}</p>}
      </section>

      <section className="bg-white border rounded p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Create Surplus Listing</h2>
        <form onSubmit={createListing} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <select value={listingForm.restaurantId} onChange={(e) => setListingForm({ ...listingForm, restaurantId: e.target.value })} required className="border rounded px-3 py-2 sm:col-span-2">
            {selectOptions}
            {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
          </select>
          <input placeholder="Title" value={listingForm.title} onChange={(e) => setListingForm({ ...listingForm, title: e.target.value })} required className="border rounded px-3 py-2" />
          <input type="number" step="0.01" min="0" placeholder="Original price" value={listingForm.originalPrice} onChange={(e) => setListingForm({ ...listingForm, originalPrice: e.target.value })} required className="border rounded px-3 py-2" />
          <input type="number" step="0.01" min="0" placeholder="Discounted price" value={listingForm.discountedPrice} onChange={(e) => setListingForm({ ...listingForm, discountedPrice: e.target.value })} required className="border rounded px-3 py-2" />
          <input type="number" min="0" placeholder="Quantity" value={listingForm.availableQuantity} onChange={(e) => setListingForm({ ...listingForm, availableQuantity: e.target.value })} required className="border rounded px-3 py-2" />
          <input type="datetime-local" value={listingForm.pickupStart} onChange={(e) => setListingForm({ ...listingForm, pickupStart: e.target.value })} required className="border rounded px-3 py-2" />
          <input type="datetime-local" value={listingForm.pickupEnd} onChange={(e) => setListingForm({ ...listingForm, pickupEnd: e.target.value })} required className="border rounded px-3 py-2" />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded sm:col-span-2">Create Listing</button>
        </form>
      </section>
    </div>
  );
};

export default OwnerDashboard;
