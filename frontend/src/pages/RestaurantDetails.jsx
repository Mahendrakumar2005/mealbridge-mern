import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import { useCart } from '../context/CartContext';

const RestaurantDetails = () => {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [error, setError] = useState('');
  const { addItem } = useCart();

  useEffect(() => {
    api.get(`/restaurants/${id}`)
      .then((res) => setRestaurant(res.data.data.restaurant))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load restaurant'));
    api.get(`/menu?restaurantId=${id}`)
      .then((res) => setMenuItems(res.data.data.items))
      .catch(() => setMenuItems([]));
  }, [id]);

  if (error) return <div className="max-w-2xl mx-auto px-4 py-12 text-red-600">{error}</div>;
  if (!restaurant) return <div className="max-w-2xl mx-auto px-4 py-12">Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-4">{restaurant.name}</h1>
      <p className="text-gray-600">{restaurant.cuisine}</p>
      <h2 className="text-xl mt-8 mb-4">Menu</h2>
      {menuItems.length === 0 ? <p>No menu items.</p> : menuItems.map((item) => (
        <div key={item._id} className="border rounded p-4 mb-4">
          <h3>{item.name}</h3>
          <p>{item.description}</p>
          <p>${item.price}</p>
          <button
            onClick={() => addItem({ menuItemId: item._id, name: item.name, price: item.price, quantity: 1, restaurantId: restaurant._id })}
            className="bg-green-600 text-white px-3 py-1 rounded mt-2"
          >
            Add to cart
          </button>
        </div>
      ))}
    </div>
  );
};

export default RestaurantDetails;
