
import { useState, useEffect} from 'react';
import './AdminHeader.css';
import { useNavigate } from 'react-router';
function AdminHeader() {

  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);

  useEffect(() => {
    const fetchAdminProfile = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/admin/profile',
          {
            credentials: 'include',
          }
        );

        const data = await response.json();

        if (response.ok) {
          setAdmin(data.admin);
        }
      } catch (error) {
        console.log(error);
      }
    };

    fetchAdminProfile();
  }, []);

  return (
    <header className="admin-header">

      <div className="admin-header-search">

      </div>

      <div className="admin-header-right">

        <div className="admin-system-status">
          <span className="admin-status-dot"></span>
          All Systems Operational
        </div>

        <div className="admin-header-profile"  onClick={() => navigate('/admin/profile')}>
          <div className="admin-profile-avatar">
            {admin?.profileImage ? (
              <img src={admin.profileImage} alt="Admin" />
            ) : (
              admin?.name?.charAt(0).toUpperCase() || 'A'
            )}
          </div>

          <div>
            <p>{admin?.name || 'Admin'}</p>
            <span>{admin?.email || 'Loading...'}</span>
          </div>
        </div>

      </div>

    </header>
  );
}

export default AdminHeader;
