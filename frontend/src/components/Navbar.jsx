import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="bg-white shadow sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between h-16">
        <Link to="/" className="text-xl font-bold text-green-700">MealBridge</Link>
        <div className="flex items-center space-x-4">
          <Link to="/restaurants" className="text-gray-700 hover:text-green-700">Restaurants</Link>
          <Link to="/surplus" className="text-gray-700 hover:text-green-700">Surplus</Link>
          {user ? (
            <>
              <Link to="/dashboard" className="text-gray-700 hover:text-green-700">Dashboard</Link>
              {user.role === 'owner' && <Link to="/owner" className="text-gray-700 hover:text-green-700">Owner</Link>}
              {user.role === 'admin' && <Link to="/admin" className="text-gray-700 hover:text-green-700">Admin</Link>}
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="text-gray-700 hover:text-green-700"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-700 hover:text-green-700">Login</Link>
              <Link to="/register" className="bg-green-600 text-white px-4 py-2 rounded">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
