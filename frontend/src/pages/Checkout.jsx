import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const Checkout = () => {
  const { items, clear } = useCart();
  const navigate = useNavigate();
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handleCheckout = async () => {
    try {
      const res = await api.post('/orders', {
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
      <p>Total: ${total}</p>
      <button onClick={handleCheckout} className="bg-green-600 text-white px-4 py-2 rounded mt-4">Place Order</button>
    </div>
  );
};

export default Checkout;
