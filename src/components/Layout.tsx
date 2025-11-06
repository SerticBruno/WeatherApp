import { Suspense, lazy } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CurrentWeatherWidgetSkeleton from './weather/CurrentWeatherWidgetSkeleton';
import './Layout.css';

const CurrentWeatherWidget = lazy(() => import('./weather/CurrentWeatherWidget'));

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const { logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="layout">
      <header className="header">
        <div className="header-content">
          <Link to="/dashboard" className="logo">
            <h1>Weather App</h1>
          </Link>
          <nav className="nav">
            <Link to="/dashboard" className="nav-link">Početna</Link>
            <Link to="/history" className="nav-link">Povijest</Link>
            <Link to="/statistics" className="nav-link">Statistike</Link>
          </nav>
          <button onClick={handleLogout} className="logout-button">
            Odjavi se
          </button>
        </div>
      </header>
      <main className="main-content">
        <Suspense fallback={<CurrentWeatherWidgetSkeleton />}>
          <CurrentWeatherWidget />
        </Suspense>
        {children}
      </main>
    </div>
  );
};

export default Layout;

