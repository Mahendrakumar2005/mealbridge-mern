import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const Restaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (cuisine.trim()) params.cuisine = cuisine.trim();
    api.get('/restaurants', { params })
      .then((res) => {
        if (active) setRestaurants(res.data.data.restaurants);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load restaurants');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [search, cuisine]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Restaurants</h1>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search restaurants"
          aria-label="Search restaurants"
          className="border rounded px-3 py-2 flex-1"
        />
        <input
          value={cuisine}
          onChange={(e) => setCuisine(e.target.value)}
          placeholder="Filter by cuisine"
          aria-label="Filter by cuisine"
          className="border rounded px-3 py-2 sm:w-64"
        />
      </div>
      {loading && <p className="text-gray-600">Loading restaurants...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && restaurants.length === 0 && <p className="text-gray-600">No restaurants found.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {restaurants.map((r) => (
          <div key={r._id} className="bg-white border rounded p-4 shadow-sm">
            <Link to={`/restaurants/${r._id}`} className="text-xl font-semibold text-green-700">{r.name}</Link>
            <p className="text-gray-600">{r.cuisine}</p>
            {r.address && <p className="text-sm text-gray-500 mt-1">{r.address}</p>}
            {r.description && <p className="text-sm text-gray-600 mt-2">{r.description}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Restaurants;
