import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ChristmasOrnament from '../components/ChristmasOrnament';
import ChristmasSnowcap from '../components/ChristmasSnowcap';
import ErrorState from '../components/ui/ErrorState';
import WorkshopReports from '../components/WorkshopReports';
import { useAuth } from '../context/AuthContext';
import { getDashboardStats } from '../services/dashboardService';
import './DashboardPage.css';

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

function DashboardMetric({ label, value, max = 100, unit = '%', variant, children }) {
  const progress = Math.min(100, Math.max(0, value / max * 100));

  return (
    <article className={['dashboard-page__metric', variant && `dashboard-page__metric--${variant}`].filter(Boolean).join(' ')}>
      <div className="dashboard-page__metric-copy">
        <h2>{label}</h2>
        <strong>{number.format(value)}<small>{unit}</small></strong>
        <p>{children}</p>
      </div>
      <svg className="dashboard-page__metric-chart" viewBox="0 0 84 84" aria-hidden="true" focusable="false">
        <circle className="dashboard-page__metric-track" cx="42" cy="42" r="34" />
        {progress > 0 && (
          <circle className="dashboard-page__metric-progress" cx="42" cy="42" r="34"
            pathLength="100" strokeDasharray={`${progress} 100`} transform="rotate(-90 42 42)" />
        )}
      </svg>
    </article>
  );
}

function DashboardPage() {
  const { role } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadStats() {
      setLoading(true);
      try {
        const data = await getDashboardStats();
        if (!ignore) {
          setStats(data);
        }
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    loadStats();
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  if (loading && !stats) {
    return (
      <div className="state-card state-card--loading" style={{ margin: '80px auto', textAlign: 'center' }}>
        <div className="state-card__spinner" />
        <p style={{ marginTop: '16px' }}>Đang tải báo cáo chỉ số KPI...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <ErrorState
        title="Không thể tải dữ liệu thống kê"
        message="Không thể kết nối hoặc tải chỉ số thống kê từ máy chủ. Vui lòng thử lại."
        onRetry={() => setReloadKey((k) => k + 1)}
      />
    );
  }

  return (
    <section className="dashboard-page">
      <header className="dashboard-page__heading christmas-banner">
        <ChristmasSnowcap />
        <div>
          <div className="christmas-banner__title">
            <h1>Dashboard workshop</h1>
            <ChristmasOrnament name="star" label="Lắc sao Giáng Sinh" />
          </div>
          <p>
            {role === 'admin'
              ? 'Theo dõi đăng ký, tham dự và phản hồi của toàn bộ workshop.'
              : 'Theo dõi đăng ký, tham dự và phản hồi của các workshop bạn tổ chức.'}
          </p>
        </div>

        <button type="button" className="btn-secondary dashboard-page__refresh" disabled={loading}
          onClick={() => setReloadKey((k) => k + 1)}>
          <span aria-hidden="true">↻</span>
          {loading ? 'Đang cập nhật…' : 'Cập nhật số liệu'}
        </button>
      </header>

      <div className="dashboard-page__metrics">
        <DashboardMetric label="Tỷ lệ lấp đầy" value={stats.average_fill_rate}>
          Chỗ đã xác nhận trên tổng sức chứa.
        </DashboardMetric>
        <DashboardMetric label="Tỷ lệ tham dự" value={stats.average_attendance_rate} variant="attendance">
          {number.format(stats.total_attended)} người điểm danh trên {number.format(stats.total_confirmed)} vé chính thức.
        </DashboardMetric>
        <DashboardMetric label="Điểm hài lòng trung bình" value={stats.average_satisfaction_score} max={5} unit="/ 5" variant="survey">
          Điểm khảo sát sau workshop.
        </DashboardMetric>
      </div>

      <WorkshopReports reports={stats.workshop_reports ?? []} />

      {/* Workshop & Registration Breakdown */}
      <div className="dashboard-page__breakdown">
        {/* Workshop status distribution */}
        <div className="dashboard-page__panel dashboard-page__panel--workshops">
          <h3 style={{ fontSize: '16px', marginBottom: '16px' }}>Cơ cấu Trạng thái Workshop: Tổng số {stats.total_workshops}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Đang mở</span>
              <strong>{stats.published_workshops}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Chờ xét duyệt</span>
              <strong style={{ color: '#b7791f' }}>{stats.pending_workshops}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Bản nháp</span>
              <strong style={{ color: '#718096' }}>{stats.draft_workshops}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Đã hoàn thành</span>
              <strong style={{ color: '#2b6cb0' }}>{stats.completed_workshops}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Đã hủy</span>
              <strong style={{ color: '#e53e3e' }}>{stats.cancelled_workshops}</strong>
            </div>
          </div>
        </div>

        {/* Registration distribution */}
        <div className="dashboard-page__panel dashboard-page__panel--registrations">
          <h3 style={{ fontSize: '16px', marginBottom: '16px' }}>Tổng hợp Đăng ký: Tổng số {stats.total_registrations}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Vé chính thức đã cấp</span>
              <strong>{stats.total_confirmed}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Đã điểm danh tham dự</span>
              <strong style={{ color: '#2f855a' }}>{stats.total_attended}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Đang trong Danh sách chờ</span>
              <strong style={{ color: '#b7791f' }}>{stats.total_waitlist}</strong>
            </div>
            {role === 'admin' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                <span>Tổng người dùng nội bộ</span>
                <strong>{stats.total_users}</strong>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Workshops Activity */}
      <div className="dashboard-page__panel">
        <h3 style={{ fontSize: '16px', marginBottom: '16px' }}>Các Workshop Gần Đây</h3>
        <div className="table-responsive">
          <table className="custom-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--surface-soft)', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '10px 14px' }}>Tiêu đề Workshop</th>
                <th style={{ padding: '10px 14px' }}>Trạng thái</th>
                <th style={{ padding: '10px 14px' }}>Đã đăng ký / Giới hạn</th>
                <th style={{ padding: '10px 14px' }}>Hàng đợi</th>
                <th style={{ padding: '10px 14px' }}>Đã điểm danh</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_workshops.map((w) => (
                <tr key={w.workshop_id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 14px' }}>
                    <strong>
                      <Link to={`/workshops/${w.workshop_id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {w.title}
                      </Link>
                    </strong>
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <span className={`status-tag status-tag--${w.status}`}>{w.status.toUpperCase()}</span>
                  </td>
                  <td style={{ padding: '10px 14px' }}>{w.confirmed_count}/{w.quota}</td>
                  <td style={{ padding: '10px 14px' }}>{w.waitlist_count}</td>
                  <td style={{ padding: '10px 14px' }}>{w.attended_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default DashboardPage;
