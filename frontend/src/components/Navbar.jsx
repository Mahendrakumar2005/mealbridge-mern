import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <nav className="bg-white shadow sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center h-16">
        <Link to="/" className="text-xl font-bold text-green-700" onClick={() => setOpen(false)}>MealBridge</Link>
        <button
          type="button"
          aria-label="Toggle navigation"
          onClick={() => setOpen(!open)}
          className="md:hidden text-gray-700 px-2 py-1 border rounded"
        >
          Menu
        </button>
        <div className={`${open ? 'flex' : 'hidden'} md:flex flex-col md:flex-row items-start md:items-center space-y-3 md:space-y-0 md:space-x-4 absolute md:static top-16 left-0 right-0 bg-white md:bg-transparent p-4 md:p-0 shadow md:shadow-none z-10`}>
          <Link to="/restaurants" className="text-gray-700 hover:text-green-700" onClick={() => setOpen(false)}>Restaurants</Link>
          <Link to="/surplus" className="text-gray-700 hover:text-green-700" onClick={() => setOpen(false)}>Surplus</Link>
          {user ? (
            <>
              <Link to="/cart" className="text-gray-700 hover:text-green-700" onClick={() => setOpen(false)}>Cart ({cartCount})</Link>
              <Link to="/orders" className="text-gray-700 hover:text-green-700" onClick={() => setOpen(false)}>Orders</Link>
              <Link to="/dashboard" className="text-gray-700 hover:text-green-700" onClick={() => setOpen(false)}>Dashboard</Link>
              {['owner', 'admin'].includes(user.role) && (
                <Link to="/owner" className="text-gray-700 hover:text-green-700" onClick={() => setOpen(false)}>Owner</Link>
              )}
              {user.role === 'admin' && (
                <Link to="/admin" className="text-gray-700 hover:text-green-700" onClick={() => setOpen(false)}>Admin</Link>
              )}
              <button type="button" onClick={handleLogout} className="text-gray-700 hover:text-green-700">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-700 hover:text-green-700" onClick={() => setOpen(false)}>Login</Link>
              <Link to="/register" className="bg-green-600 text-white px-4 py-2 rounded" onClick={() => setOpen(false)}>Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
