import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ChristmasSnowcap from '../components/ChristmasSnowcap';
import ChristmasSleigh from '../components/ChristmasSleigh';
import ErrorState from '../components/ui/ErrorState';
import { useAuth } from '../context/AuthContext';
import { getDashboardStats } from '../services/dashboardService';
import { getMyRegistrations } from '../services/registrationService';
import { getWorkshops } from '../services/workshopService';
import { formatDateTime, getWorkshopLifecycle, parseUtcDate } from '../utils/workshopStatus';

function HomePage() {
  const { user, role } = useAuth();
  const [upcomingWorkshops, setUpcomingWorkshops] = useState([]);
  const [myWaitlists, setMyWaitlists] = useState([]);
  const [myRegistrationsCount, setMyRegistrationsCount] = useState(0);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [hasError, setHasError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Cập nhật mốc thời gian tự động (15s/lần), dọn timer khi unmount
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadHomeData() {
      setLoading(true);
      setHasError(false);
      try {
        const workshopsData = await getWorkshops({ status: 'published' });
        if (!ignore) {
          setUpcomingWorkshops(workshopsData);
        }

        if (role === 'participant') {
          const myRegs = await getMyRegistrations();
          if (!ignore) {
            setMyRegistrationsCount(myRegs.filter((r) => r.status === 'confirmed' || r.status === 'attended').length);
            setMyWaitlists(myRegs.filter((r) => r.status === 'waitlist'));
          }
        } else if (role === 'admin' || role === 'organizer') {
          const stats = await getDashboardStats();
          if (!ignore) {
            setDashboardStats(stats);
          }
        }
      } catch (err) {
        console.error('Error loading home data:', err);
        if (!ignore) {
          setHasError(true);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    loadHomeData();
    return () => {
      ignore = true;
    };
  }, [role, reloadKey]);

  // Chỉ hiển thị workshop SẮP TỚI hoặc ĐANG DIỄN RA: loại trừ sự kiện đã kết thúc
  const futureWorkshops = upcomingWorkshops
    .filter((w) => {
      const lc = getWorkshopLifecycle(w, currentTime);
      return lc.phase === 'upcoming' || lc.phase === 'ongoing';
    })
    .sort((a, b) => {
      const timeA = parseUtcDate(a.start_at)?.getTime() || 0;
      const timeB = parseUtcDate(b.start_at)?.getTime() || 0;
      return timeA - timeB;
    });

  const nextWorkshop = futureWorkshops.length > 0 ? futureWorkshops[0] : null;
  const nextLifecycle = nextWorkshop ? getWorkshopLifecycle(nextWorkshop, currentTime) : null;

  if (loading) {
    return (
      <div className="state-card state-card--loading" style={{ margin: '80px auto', textAlign: 'center' }}>
        <div className="state-card__spinner" />
        <p style={{ marginTop: '16px' }}>Đang tải thông tin trang chủ...</p>
      </div>
    );
  }

  if (hasError) {
    return (
      <ErrorState
        title="Không thể tải dữ liệu trang chủ"
        message="Không thể kết nối đến máy chủ hoặc dữ liệu bị gián đoạn. Vui lòng thử lại."
        onRetry={() => setReloadKey((k) => k + 1)}
      />
    );
  }

  return (
    <section className="home-page">
      <div className="home-page__header home-page__header--christmas christmas-banner">
        <ChristmasSnowcap />
        <div className="home-page__intro">
          <h1>
            Xin chào, {user?.full_name || 'Bạn'}
          </h1>
          <p className="home-page__subtitle">
            {role === 'admin' && 'Bảng điều phối quản trị hệ thống, xét duyệt sự kiện và theo dõi nhật ký hoạt động.'}
            {role === 'organizer' && 'Quản lý các Workshop do bạn tổ chức, theo dõi đăng ký và điểm danh.'}
            {role === 'participant' && 'Khám phá Workshop bổ ích, theo dõi vé tham gia và danh sách chờ của bạn.'}
          </p>
        </div>

        <div className="home-page__header-actions">
          {role === 'organizer' && (
            <Link to="/organizer/workshops" className="home-page__primary-button">
              + Quản lý Workshop
            </Link>
          )}
          {role === 'admin' && (
            <Link to="/admin/reviews" className="home-page__primary-button">
              Xét duyệt Workshop
            </Link>
          )}
          {role === 'participant' && (
            <Link to="/workshops" className="home-page__primary-button">
              Tìm Workshop
            </Link>
          )}
        </div>
        <ChristmasSleigh />
      </div>

      {/* Featured Statistics & Cards */}
      <div className="home-page__stats">
        {nextWorkshop ? (
          <div className="dashboard-card dashboard-card--featured">
            <div className="dashboard-card__top">
              <span className="dashboard-card__label">
                {nextLifecycle?.isOngoing ? 'Workshop đang diễn ra' : 'Workshop sắp diễn ra'}
              </span>
              <span className={`dashboard-card__badge ${nextLifecycle?.badgeClass || ''}`}>
                {nextLifecycle?.label || 'Sắp tới'}
              </span>
            </div>

            <h2>{nextWorkshop.title}</h2>

            <div className="dashboard-card__info">
              <span>Thời gian: {formatDateTime(nextWorkshop.start_at)}</span>
              <span>Địa điểm: {nextWorkshop.location}</span>
            </div>

            <div className="dashboard-card__countdown">
              <strong>{nextWorkshop.confirmed_count}/{nextWorkshop.quota}</strong>
              <span>chỗ đã đăng ký</span>
            </div>

            <Link to={`/workshops/${nextWorkshop.workshop_id}`} className="dashboard-card__link">
              Xem chi tiết <span>→</span>
            </Link>
          </div>
        ) : (
          <div className="dashboard-card dashboard-card--featured">
            <div className="dashboard-card__top">
              <span className="dashboard-card__label">Trạng thái Workshop</span>
            </div>
            <h2>Chưa có workshop sắp tới</h2>
            <p style={{ color: 'var(--muted)', fontSize: '13px', margin: '12px 0' }}>
              Hiện chưa có workshop nào sắp diễn ra. Hãy theo dõi danh sách để cập nhật sự kiện mới nhất.
            </p>
            <Link to="/workshops" className="dashboard-card__link">
              Xem tất cả <span>→</span>
            </Link>
          </div>
        )}

        {/* Dynamic Metric Card based on Role */}
        {role === 'participant' ? (
          <div className="dashboard-card dashboard-card--attendance">
            <p className="dashboard-card__label">Vé tham dự của bạn</p>
            <strong className="dashboard-card__number">{myRegistrationsCount}</strong>
            <span className="dashboard-card__muted">Workshop đã đăng ký</span>
          </div>
        ) : (
          <div className="dashboard-card dashboard-card--attendance">
            <p className="dashboard-card__label">Tỷ lệ lấp đầy</p>
            <strong className="dashboard-card__number">
              {dashboardStats ? `${dashboardStats.average_fill_rate}%` : '--'}
            </strong>
            <span className="dashboard-card__muted">Trung bình toàn hệ thống</span>
          </div>
        )}
      </div>

      {/* Participant Waitlist section */}
      {role === 'participant' && myWaitlists.length > 0 && (
        <div className="home-page__section">
          <div className="home-page__section-header">
            <div>
              <h2>Danh sách chờ của bạn</h2>
            </div>
            <Link to="/waitlist" className="text-link">
              Xem tất cả →
            </Link>
          </div>

          <div className="waitlist-grid">
            {myWaitlists.map((item) => (
              <div className="waitlist-card" key={item.registration_id}>
                <div className="waitlist-card__content">
                  <span className="waitlist-card__dot" />
                  <div>
                    <h3>{item.workshop_title}</h3>
                    <p>Đăng ký lúc: {formatDateTime(item.registered_at)}</p>
                  </div>
                </div>
                <span className="waitlist-card__position">
                  #{item.waitlist_position || 'Chờ'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Shortcuts */}
      <div className="home-page__section">
        <div className="home-page__section-header">
          <div>
            <h2>Truy cập nhanh</h2>
          </div>
        </div>

        <div className="shortcut-grid">
          {role === 'participant' && (
            <Link to="/check-in" className="shortcut-card shortcut-card--scan">
              <svg className="shortcut-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M5 12h14" />
              </svg>
              <div>
                <h3>Mã QR Điểm danh</h3>
                <p>Quét hoặc nhập mã điểm danh</p>
              </div>
              <span>→</span>
            </Link>
          )}

          <Link to="/workshops" className="shortcut-card shortcut-card--discover">
            <svg className="shortcut-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="8" />
              <path d="m15.5 8.5-2 5-5 2 2-5z" />
            </svg>
            <div>
              <h3>Khám phá Workshop</h3>
              <p>Xem các Workshop đang mở</p>
            </div>
            <span>→</span>
          </Link>

          {role === 'participant' && (
            <Link to="/my-tickets" className="shortcut-card shortcut-card--tickets">
              <svg className="shortcut-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 7v3m0 3v3" />
              </svg>
              <div>
                <h3>Vé của tôi</h3>
                <p>Xem mã QR và trạng thái đăng ký</p>
              </div>
              <span>→</span>
            </Link>
          )}

          {role === 'organizer' && (
            <Link to="/organizer/workshops" className="shortcut-card shortcut-card--manage">
              <svg className="shortcut-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <rect x="4" y="6" width="16" height="14" rx="2" />
                <path d="M8 4v4m8-4v4M4 11h16m-11 5 2 2 4-4" />
              </svg>
              <div>
                <h3>Quản lý Workshop</h3>
                <p>Tạo mới, điểm danh, khảo sát</p>
              </div>
              <span>→</span>
            </Link>
          )}

          {role === 'admin' && (
            <Link to="/admin/reviews" className="shortcut-card shortcut-card--review">
              <svg className="shortcut-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <rect x="5" y="5" width="14" height="16" rx="2" />
                <path d="M9 3h6v4H9zM8 14l3 3 5-6" />
              </svg>
              <div>
                <h3>Xét duyệt sự kiện</h3>
                <p>Phê duyệt các Workshop chờ duyệt</p>
              </div>
              <span>→</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export default HomePage;
