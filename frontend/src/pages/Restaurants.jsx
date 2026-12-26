import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const Restaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  useEffect(() => {
    api.get('/restaurants').then((res) => setRestaurants(res.data.data.restaurants));
  }, []);
  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Restaurants</h1>
      {restaurants.map((r) => (
        <div key={r._id} className="border rounded p-4 mb-4">
          <Link to={`/restaurants/${r._id}`} className="text-xl font-semibold text-green-700">{r.name}</Link>
          <p className="text-gray-600">{r.cuisine}</p>
        </div>
      ))}
    </div>
  );
};

export default Restaurants;
