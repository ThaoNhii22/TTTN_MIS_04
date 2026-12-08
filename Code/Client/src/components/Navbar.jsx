import { useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChristmasGiftSleigh } from './ChristmasSleigh';
import NotificationBell from './NotificationBell';
import RoleBadge from './RoleBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/useToast';

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const onProfile = /^\/profile\/?$/.test(location.pathname);
  const { user, role, logout, isAuthenticated } = useAuth();
  const profileLabel = onProfile ? 'Đóng hồ sơ tài khoản' : `Xem hồ sơ tài khoản của ${user?.full_name ?? ''}`;
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef(null);

  const handleLogout = async () => {
    await logout();
    toast.info('Bạn đã đăng xuất khỏi hệ thống thành công.');
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar__snow" aria-hidden="true" />
      <div className="navbar__sleigh-track" aria-hidden="true">
        <div className="navbar__sleigh-carrier">
          <ChristmasGiftSleigh />
        </div>
      </div>
      <div className="navbar__brand">
        <NavLink to="/" aria-label="Workshop MIS">Workshop&nbsp;<span>MIS</span></NavLink>
      </div>

      <button type="button" className="navbar__menu-toggle" ref={menuToggle}
        aria-controls="primary-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
        <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span> Menu
      </button>
      <nav id="primary-navigation" className="navbar__menu" data-open={menuOpen} aria-label="Điều hướng chính"
        onClick={(event) => { if (event.target.closest('a')) setMenuOpen(false); }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) {
            setMenuOpen(false);
            menuToggle.current?.focus();
          }
        }}>
        <NavLink
          to="/"
          className={({ isActive }) =>
            isActive ? 'navbar__link active' : 'navbar__link'
          }
        >
          Trang chủ
        </NavLink>

        <NavLink
          to="/workshops"
          className={({ isActive }) =>
            isActive ? 'navbar__link active' : 'navbar__link'
          }
        >
          Workshop
        </NavLink>

        {/* Participant Links */}
        {role === 'participant' && (
          <>
            <NavLink
              to="/my-tickets"
              className={({ isActive }) =>
                isActive ? 'navbar__link active' : 'navbar__link'
              }
            >
              Vé của tôi
            </NavLink>
            <NavLink
              to="/waitlist"
              className={({ isActive }) =>
                isActive ? 'navbar__link active' : 'navbar__link'
              }
            >
              Waitlist
            </NavLink>
          </>
        )}

        {isAuthenticated && (
          <NavLink
            to="/check-in"
            className={({ isActive }) =>
              isActive ? 'navbar__link active' : 'navbar__link'
            }
          >
            Check-in QR
          </NavLink>
        )}

        {/* Organizer Links */}
        {role === 'organizer' && (
          <>
            <NavLink
              to="/organizer/workshops"
              className={({ isActive }) =>
                isActive ? 'navbar__link active' : 'navbar__link'
              }
            >
              Quản lý Workshop
            </NavLink>
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                isActive ? 'navbar__link active' : 'navbar__link'
              }
            >
              Dashboard KPI
            </NavLink>
          </>
        )}

        {/* Admin Links */}
        {role === 'admin' && (
          <>
            <NavLink
              to="/admin/reviews"
              className={({ isActive }) =>
                isActive ? 'navbar__link active' : 'navbar__link'
              }
            >
              Xét duyệt
            </NavLink>
            <NavLink
              to="/admin/users"
              className={({ isActive }) =>
                isActive ? 'navbar__link active' : 'navbar__link'
              }
            >
              Quản lý User
            </NavLink>
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                isActive ? 'navbar__link active' : 'navbar__link'
              }
            >
              Dashboard KPI
            </NavLink>
            <NavLink
              to="/admin/audit-logs"
              className={({ isActive }) =>
                isActive ? 'navbar__link active' : 'navbar__link'
              }
            >
              Audit Logs
            </NavLink>
          </>
        )}
      </nav>

      {isAuthenticated && user && (
        <div className="navbar__user-section">
          <NotificationBell key={user.user_id} />
          <Link to={onProfile ? location.state?.profileOrigin || '/' : '/profile'}
            state={onProfile ? null : { profileOrigin: location.pathname + location.search + location.hash }}
            replace={onProfile}
            onClick={() => setMenuOpen(false)}
            className={onProfile ? 'navbar__profile active' : 'navbar__profile'}
            aria-label={profileLabel} title={profileLabel}>
            <svg className="navbar__profile-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="8" r="3" />
              <path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2" />
            </svg>
            <span className="navbar__user-info">
              <span className="navbar__user-name">{user.full_name}</span>
              <RoleBadge role={role} />
            </span>
          </Link>

          <button
            className="navbar__icon-button navbar__icon-button--logout"
            type="button"
            onClick={handleLogout}
            aria-label="Đăng xuất"
            title="Đăng xuất"
          >
            <svg
              className="navbar__icon"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M10 5H6.5C5.67 5 5 5.67 5 6.5V17.5C5 18.33 5.67 19 6.5 19H10"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M14 8L18 12L14 16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M10 12H18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      )}
    </header>
  );
}

export default Navbar;
