import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useCart } from '../context/CartContext';

const RestaurantDetails = () => {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [error, setError] = useState('');
  const { addItem } = useCart();

  useEffect(() => {
    let active = true;
    setMenuLoading(true);
    setError('');
    api.get(`/restaurants/${id}`)
      .then((res) => { if (active) setRestaurant(res.data.data.restaurant); })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'Failed to load restaurant'); });
    api.get('/menu', { params: { restaurantId: id } })
      .then((res) => { if (active) setMenuItems(res.data.data.items); })
      .catch(() => { if (active) setMenuItems([]); })
      .finally(() => { if (active) setMenuLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (error) return <div className="max-w-2xl mx-auto px-4 py-12 text-red-600">{error} <Link to="/restaurants" className="underline">Back to restaurants</Link></div>;
  if (!restaurant) return <div className="max-w-2xl mx-auto px-4 py-12 text-gray-600">Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Link to="/restaurants" className="text-green-700 hover:underline text-sm">&larr; All restaurants</Link>
      <h1 className="text-3xl font-bold mt-4 mb-2">{restaurant.name}</h1>
      <p className="text-gray-600">{restaurant.cuisine}</p>
      {restaurant.address && <p className="text-gray-600">{restaurant.address}</p>}
      {restaurant.description && <p className="text-gray-700 mt-2">{restaurant.description}</p>}
      <h2 className="text-xl mt-8 mb-4">Menu</h2>
      {menuLoading && <p className="text-gray-600">Loading menu...</p>}
      {!menuLoading && menuItems.length === 0 && <p className="text-gray-600">No menu items available.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {menuItems.map((item) => (
          <div key={item._id} className="bg-white border rounded p-4 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-semibold">{item.name}</h3>
              {item.description && <p className="text-sm text-gray-600">{item.description}</p>}
              <p className="font-semibold mt-2">${item.price}</p>
            </div>
            <button
              onClick={() => addItem({ menuItemId: item._id, name: item.name, price: item.price, quantity: 1, restaurantId: restaurant._id })}
              disabled={!item.availability}
              className="bg-green-600 text-white px-3 py-1 rounded mt-2 disabled:bg-gray-400 self-start"
            >
              {item.availability ? 'Add to cart' : 'Unavailable'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RestaurantDetails;
