
import { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router';
import './AdminNavbar.css';
import LogoutConfirmation from './LogoutConfirmation';

function AdminNavbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = async () => {
    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/admin/logout',
        {
          method: 'POST',
          credentials: 'include',
        }
      );

      if (!response.ok) {
        throw new Error('Admin logout failed');
      }

      setShowLogoutModal(false);
      navigate('/admin/login', { replace: true });

    } catch (error) {
      console.error('Admin logout failed:', error);
    }
  };

  return (
    <aside className="admin-sidebar">

      <div className="admin-sidebar-brand">
        <h2>VisionHUB</h2>
        <span>OPERATIONS CORE</span>
      </div>

      <div className="admin-sidebar-role">
        <small>ROLE</small>
        <p>ADMIN</p>
      </div>

      <nav className="admin-sidebar-menu">

        <NavLink
          to="/admin/dashboard"
          className={({ isActive }) =>
            isActive ? 'admin-menu-link active' : 'admin-menu-link'
          }
        >
          Dashboard
        </NavLink>

     <NavLink
      to="/admin/customers"
      className={({ isActive }) =>
      isActive || location.pathname === '/admin/customer-details'
       ? 'admin-menu-link active' : 'admin-menu-link'
        }
    >
     Customers
      </NavLink>

      <NavLink
        to="/admin/products"
        className={({ isActive }) =>
          isActive ? 'admin-menu-link active' : 'admin-menu-link'
        }
      >
        Products
      </NavLink>
      
      <NavLink
        to="/admin/category"
        className={({ isActive }) =>
          isActive ? 'admin-menu-link active' : 'admin-menu-link'
        }
      >
        Category
      </NavLink>


      <NavLink
        to="/admin/coupon"
        className={({ isActive }) =>
          isActive ? 'admin-menu-link active' : 'admin-menu-link'
        }
      >
        Coupon
      </NavLink>

      <NavLink
        to="/admin/offer"
        className={({ isActive }) =>
          isActive ? 'admin-menu-link active' : 'admin-menu-link'
        }
      >
        Offer
      </NavLink>

      <NavLink
        to="/admin/orders"
        className={({ isActive }) =>
          isActive ? 'admin-menu-link active' : 'admin-menu-link'
        }
      >
        Orders
      </NavLink>
      <NavLink
        to="/admin/reviews"
        className={({ isActive }) =>
          isActive ? 'admin-menu-link active' : 'admin-menu-link'
        }
      >
        Reviews
      </NavLink>


        <button
          type="button"
          className="admin-menu-logout"
          onClick={()=>setShowLogoutModal(true)}
        >
          Log out
        </button>

      </nav>

      {showLogoutModal && (
        <LogoutConfirmation
          onCancel={() => setShowLogoutModal(false)}
          onConfirm={handleLogout}
        />
      )}

    </aside>
  );
}

export default AdminNavbar;
