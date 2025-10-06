import { Outlet } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const Layout = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="App">
      {isAuthenticated && <Navbar />}
      <div className="main-content">
        {isAuthenticated && <Sidebar />}
        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default Layout;