
import { useNavigate, Link } from 'react-router';
import { useState } from 'react';
import './profileNav.css';
import { User, Package, Wallet } from 'lucide-react';
import LogoutConfirmation from './LogoutConfirmation';

function ProfileNav({ user, activeItem = 'Personal Information', onLogout }) {
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const menuItems = [
    { label: 'Personal Information', icon: User, path: '/profile' },
    { label: 'My Orders', icon: Package, path: '/profile/my-orders' },
    { label: 'My Wallet', icon: Wallet, path: '/profile/my-wallet' },
  ];

  return (
    <aside className="profile-sidebar">
      <div className="profile-user-card">
        <div className="profile-sidebar-avatar">
          {user?.profileImage ? (
            <img src={user.profileImage} alt="Profile" />
          ) : (
            <span>{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
          )}
        </div>

        <h3>{user?.name || 'User Name'}</h3>
        <p>{user?.email || 'Email address'}</p>
        <p>{user?.phone || 'Phone number'}</p>
      </div>

      <nav className="profile-menu">
        {menuItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => navigate(item.path)}
            className={`profile-menu-item ${
              activeItem === item.label ? 'active' : ''
            }`}
          >
            <item.icon size={17} strokeWidth={1.8} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="profile-sidebar-actions">
        <Link to="/home" className="profile-home-button">
          Go to Home
        </Link>

        <button
          type="button"
          className="profile-logout-button"
          onClick={() => setShowLogoutModal(true)}
        >
          Log Out
        </button>
      </div>

      {showLogoutModal && (
        <LogoutConfirmation
          onCancel={() => setShowLogoutModal(false)}
          onConfirm={onLogout}
        />
      )}
    </aside>
  );
}

export default ProfileNav;
