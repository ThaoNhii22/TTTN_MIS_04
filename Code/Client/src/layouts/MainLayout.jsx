import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import WorkshopAssistant from '../components/WorkshopAssistant';
import { useAuth } from '../context/AuthContext';

function MainLayout() {
  const { user, role, isLoading } = useAuth();
  return (
    <div className="app-layout">
      <Navbar />

      <main className="app-layout__content">
        <Outlet />
      </main>
      {!isLoading && ['participant', 'organizer'].includes(role) &&
        <WorkshopAssistant key={`${user.user_id}-${role}`} role={role} />}
    </div>
  );
}

export default MainLayout;
