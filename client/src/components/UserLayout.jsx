import { Outlet } from 'react-router';
import Footer from './Footer.jsx';

function UserLayout() {
  return (
    <div className="user-layout">
      <main className="user-layout-content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default UserLayout;