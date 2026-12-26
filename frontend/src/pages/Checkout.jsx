import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const Checkout = () => {
  const { items, clear } = useCart();
  const navigate = useNavigate();
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const restaurantIds = [...new Set(items.map((i) => i.restaurantId).filter(Boolean))];

  const handleCheckout = async () => {
    if (items.length === 0) return;
    if (restaurantIds.length !== 1) {
      alert('All items must belong to the same restaurant.');
      return;
    }
    try {
      const res = await api.post('/orders', {
        restaurantId: restaurantIds[0],
        items: items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
      });
      clear();
      navigate('/orders');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Checkout</h1>
      {items.length === 0 ? <p>Your cart is empty.</p> : (
        <>
          <p>Total: ${total}</p>
          {restaurantIds.length !== 1 && <p className="text-red-600">All items must belong to the same restaurant.</p>}
          <button onClick={handleCheckout} disabled={restaurantIds.length !== 1} className="bg-green-600 text-white px-4 py-2 rounded mt-4">Place Order</button>
        </>
      )}
    </div>
  );
};

export default Checkout;
