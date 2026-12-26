import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';

const RestaurantDetails = () => {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  useEffect(() => {
    api.get(`/restaurants/${id}`).then((res) => setRestaurant(res.data.data.restaurant));
    api.get(`/menu?restaurantId=${id}`).then((res) => setMenuItems(res.data.data.items));
  }, [id]);
  if (!restaurant) return <div>Loading...</div>;
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-4">{restaurant.name}</h1>
      <p className="text-gray-600">{restaurant.cuisine}</p>
      <h2 className="text-xl mt-8 mb-4">Menu</h2>
      {menuItems.map((item) => (
        <div key={item._id} className="border rounded p-4 mb-4">
          <h3>{item.name}</h3>
          <p>{item.description}</p>
          <p>${item.price}</p>
        </div>
      ))}
    </div>
  );
};

export default RestaurantDetails;
