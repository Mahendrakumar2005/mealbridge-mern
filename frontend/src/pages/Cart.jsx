import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';

const Cart = () => {
  const { items, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Cart</h1>
      {items.length === 0 ? <p>Your cart is empty.</p> : (
        <>
          {items.map((item) => (
            <div key={item.menuItemId} className="flex items-center justify-between border rounded p-4 mb-2">
              <div>
                <p className="font-semibold">{item.name}</p>
                <p>${item.price} x {item.quantity}</p>
              </div>
              <div className="flex items-center space-x-2">
                <button onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}>-</button>
                <span>{item.quantity}</span>
                <button onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}>+</button>
                <button onClick={() => removeItem(item.menuItemId)}>Remove</button>
              </div>
            </div>
          ))}
          <p className="mt-4 text-xl">Total: ${total}</p>
          <button onClick={() => navigate('/checkout')} className="bg-green-600 text-white px-4 py-2 rounded mt-4">Checkout</button>
        </>
      )}
    </div>
  );
};

export default Cart;
