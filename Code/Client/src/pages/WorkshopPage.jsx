import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import workshopCovers from '../assets/workshop-covers.webp';
import ChristmasOrnament from '../components/ChristmasOrnament';
import ChristmasSnowcap from '../components/ChristmasSnowcap';
import ErrorState from '../components/ui/ErrorState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/useToast';
import { getWorkshops } from '../services/workshopService';
import { formatDateTime } from '../utils/dateUtils';
import { getWorkshopLifecycle, isRegistrationOpen } from '../utils/workshopStatus';
import './WorkshopPage.css';

function WorkshopPage() {
  const { role } = useAuth();
  const toast = useToast();
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [reloadKey, setReloadKey] = useState(0);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const queryStatus = statusFilter === 'all' || statusFilter === 'completed' ? null : statusFilter;
  const visibleWorkshops = workshops.map((workshop) => ({
    workshop,
    registrationOpen: isRegistrationOpen(workshop, currentTime),
    lifecycle: getWorkshopLifecycle(workshop, currentTime),
  })).filter(({ workshop, lifecycle, registrationOpen }) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'completed') return lifecycle.phase === 'completed';
    if (statusFilter === 'published') return registrationOpen;
    return workshop.status === statusFilter;
  });

  // Tự động cập nhật mốc thời gian (15s/lần), dọn timer khi unmount
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadWorkshops() {
      setLoading(true);
      setHasError(false);
      try {
        const params = {};
        if (queryStatus) {
          params.status = queryStatus;
        }
        if (appliedSearch.trim()) {
          params.search = appliedSearch.trim();
        }
        const data = await getWorkshops(params);
        if (!ignore) {
          setWorkshops(data);
        }
      } catch (err) {
        console.error('Error fetching workshops:', err);
        if (!ignore) {
          setHasError(true);
          toast.apiError(err, 'Không thể tải danh sách Workshop.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    loadWorkshops();
    return () => {
      ignore = true;
    };
  }, [queryStatus, appliedSearch, reloadKey, toast]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(searchTerm);
  };

  return (
    <section className="workshop-page" style={{ '--workshop-covers': `url("${workshopCovers}")` }}>
      <header className="workshop-page__hero christmas-banner">
        <ChristmasSnowcap />
        <div>
          <h1>Khám phá Workshop</h1>
          <p>
            Tìm workshop theo chủ đề hoặc địa điểm và xem số chỗ còn lại trước khi đăng ký.
          </p>
        </div>
        <ChristmasOrnament name="tree" label="Lắc cây thông Giáng Sinh" />
      </header>

      <div className="workshop-toolbar" role="group" aria-label="Tìm và lọc workshop">
        <form className="workshop-search" onSubmit={handleSearchSubmit}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M16 16L20 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            aria-label="Tìm theo tiêu đề hoặc địa điểm"
            placeholder="Tìm theo tiêu đề hoặc địa điểm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="submit" className="search-submit-btn">Tìm</button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select"
          aria-label="Trạng thái workshop"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="published">Đang mở</option>
          <option value="completed">Đã kết thúc</option>
          {(role === 'admin' || role === 'organizer') && (
            <>
              <option value="pending">Chờ duyệt</option>
              <option value="draft">Bản nháp</option>
              <option value="cancelled">Đã hủy</option>
            </>
          )}
        </select>
      </div>

      <div className="workshop-page__result" role="status">
        {loading ? 'Đang tải...' : !hasError && <><strong>{visibleWorkshops.length}</strong> Workshop</>}
      </div>

      {loading ? (
        <div className="state-card state-card--loading" style={{ margin: '40px auto', textAlign: 'center' }}>
          <div className="state-card__spinner" />
          <p style={{ marginTop: '12px' }}>Đang tải danh sách Workshop...</p>
        </div>
      ) : hasError ? (
        <ErrorState
          title="Không thể tải danh sách Workshop"
          message="Đã có lỗi xảy ra khi kết nối đến máy chủ. Vui lòng kiểm tra lại mạng hoặc thử lại."
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : visibleWorkshops.length === 0 ? (
        <div className="workshop-empty">
          <div className="workshop-empty__icon">W</div>
          <h2>Không tìm thấy Workshop nào</h2>
          <p>Hãy thử thay đổi từ khóa hoặc bộ lọc tìm kiếm.</p>
        </div>
      ) : (
        <div className="workshop-grid">
          {visibleWorkshops.map(({ workshop: w, lifecycle, registrationOpen }) => {
            const fillPercent = Math.min(100, Math.round((w.confirmed_count / w.quota) * 100));
            const remaining = Math.max(0, w.quota - w.confirmed_count);

            return (
              <article className="workshop-card" key={w.workshop_id}>
                <div className="workshop-card__cover" data-cover={w.workshop_id % 4}>
                  <span className={`status-tag ${lifecycle.badgeClass}`}>{lifecycle.label}</span>
                  {registrationOpen && w.is_full && (
                    <span className="status-tag status-tag--full">Đã hết chỗ</span>
                  )}
                </div>

                <div className="workshop-card__body">
                  <h2>{w.title}</h2>
                  <p className="workshop-card__description">{w.description}</p>

                  <dl className="workshop-card__meta">
                    <div>
                      <dt>Thời gian</dt>
                      <dd>{formatDateTime(w.start_at, false)}</dd>
                    </div>
                    <div>
                      <dt>Địa điểm</dt>
                      <dd>{w.location || 'Chưa cập nhật'}</dd>
                    </div>
                  </dl>

                  <div className="workshop-card__quota">
                    <div className="workshop-card__quota-header">
                      <span>Chỗ đã xác nhận</span>
                      <strong>{w.confirmed_count}/{w.quota}</strong>
                    </div>

                    <div className="workshop-card__progress">
                      <span style={{ width: `${fillPercent}%` }} />
                    </div>

                    {registrationOpen && (
                      <div className="workshop-card__availability">
                        <span>{w.is_full ? 'Hàng đợi' : `Còn ${remaining} chỗ`}</span>
                        {w.waitlist_count > 0 && <span>{w.waitlist_count} người chờ</span>}
                      </div>
                    )}
                  </div>

                  <Link to={`/workshops/${w.workshop_id}`} className="workshop-card__button">
                    Xem chi tiết <span>→</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default WorkshopPage;
