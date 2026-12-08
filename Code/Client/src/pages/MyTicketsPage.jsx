import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ChristmasOrnament from '../components/ChristmasOrnament';
import ChristmasSnowcap from '../components/ChristmasSnowcap';
import TicketQr from '../components/TicketQr';
import Modal from '../components/ui/Modal';
import { useToast } from '../context/useToast';
import { cancelRegistration, getMyRegistrations } from '../services/registrationService';
import { submitSurvey } from '../services/surveyService';
import { formatDateTime } from '../utils/dateUtils';
import './MyTicketsPage.css';

const ticketFilters = [
  { key: 'all', label: 'Tất cả' },
  { key: 'confirmed', label: 'Vé chính thức' },
  { key: 'waitlist', label: 'Hàng đợi' },
  { key: 'attended', label: 'Đã tham dự' },
  { key: 'cancelled', label: 'Đã hủy' },
];
const statusLabels = Object.fromEntries(ticketFilters.map(({ key, label }) => [key, label]));

function MyTicketsPage() {
  const toast = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');

  // Cancel Modal State
  const [selectedReg, setSelectedReg] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Bận lịch cá nhân đột xuất');

  // Survey Modal State
  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [surveyRating, setSurveyRating] = useState(5);
  const [surveyFeedback, setSurveyFeedback] = useState('');

  const [isProcessing, setIsProcessing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadTickets() {
      setLoading(true);
      try {
        const data = await getMyRegistrations();
        if (!ignore) {
          setRegistrations(data);
        }
      } catch (err) {
        console.error('Error fetching my tickets:', err);
        toast.apiError(err, 'Không thể tải danh sách vé của bạn.');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    loadTickets();
    return () => {
      ignore = true;
    };
  }, [reloadKey, toast]);

  const handleCancel = async (e) => {
    if (e) e.preventDefault();
    if (!selectedReg) return;
    setIsProcessing(true);

    try {
      await cancelRegistration(selectedReg.registration_id, cancelReason);
      setShowCancelModal(false);
      toast.success(`Đã hủy vé tham gia Workshop "${selectedReg.workshop_title}" thành công.`);
      setSelectedReg(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.apiError(err, 'Không thể hủy vé đăng ký.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSurveySubmit = async (e) => {
    if (e) e.preventDefault();
    if (!selectedReg) return;
    setIsProcessing(true);

    try {
      await submitSurvey({
        registration_id: selectedReg.registration_id,
        rating: Number(surveyRating),
        answers: {},
        feedback: surveyFeedback.trim(),
      });
      setShowSurveyModal(false);
      toast.success('Đã gửi đánh giá khảo sát thành công. Cảm ơn ý kiến quý báu của bạn!');
      setSelectedReg(null);
      setRegistrations((prev) =>
        prev.map((r) =>
          r.registration_id === selectedReg.registration_id
            ? { ...r, is_survey_available: false }
            : r
        )
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.apiError(err, 'Gửi khảo sát đánh giá thất bại.');
    } finally {
      setIsProcessing(false);
    }
  };

  const ticketCounts = registrations.reduce((counts, ticket) => {
    counts[ticket.status] = (counts[ticket.status] ?? 0) + 1;
    return counts;
  }, { all: registrations.length });
  const filteredTickets = selectedFilter === 'all'
    ? registrations
    : registrations.filter((ticket) => ticket.status === selectedFilter);

  return (
    <section className="my-tickets-page">
      <header className="home-page__header christmas-banner tickets-hero">
        <ChristmasSnowcap />
        <div>
          <div className="christmas-banner__title">
            <h1>Vé của tôi</h1>
            <ChristmasOrnament name="stocking" label="Lắc tất Giáng Sinh" />
          </div>
          <p className="home-page__subtitle">
            Xem vé tham dự, theo dõi hàng đợi và đánh giá workshop sau sự kiện.
          </p>
        </div>
        <Link to="/workshops" className="home-page__primary-button">
          Khám phá Workshop <span aria-hidden="true">→</span>
        </Link>
      </header>

      <div className="tickets-filter" role="group" aria-label="Lọc theo trạng thái vé">
        {ticketFilters.map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={selectedFilter === tab.key}
            onClick={() => setSelectedFilter(tab.key)}
          >
            {tab.label}
            {!loading && <span>{ticketCounts[tab.key] ?? 0}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="state-card state-card--loading" style={{ margin: '60px auto', textAlign: 'center' }}>
          <div className="state-card__spinner" />
          <p style={{ marginTop: '12px' }}>Đang tải danh sách vé...</p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="workshop-empty">
          <div className="workshop-empty__icon">W</div>
          <h2>Không có lượt đăng ký nào</h2>
          <p>Bạn chưa có vé hoặc lượt đăng ký nào trong mục này.</p>
          <Link to="/workshops" className="home-page__primary-button" style={{ marginTop: '16px' }}>
            Tìm Workshop ngay
          </Link>
        </div>
      ) : (
        <div className="tickets-list">
          {filteredTickets.map((t) => (
            <article className={`my-ticket my-ticket--${t.status}`} key={t.registration_id}>
              <div className="my-ticket__body">
                <div className="my-ticket__header">
                  <span className={`status-tag status-tag--${t.status}`}>
                    {t.status === 'waitlist' && t.waitlist_position != null
                      ? `Hàng đợi #${t.waitlist_position}`
                      : statusLabels[t.status] ?? t.status}
                  </span>
                  <span className="my-ticket__reference">REG-{t.registration_id}</span>
                </div>
                <h3>
                  <Link to={`/workshops/${t.workshop_id}`}>
                    {t.workshop_title}
                  </Link>
                </h3>

                <dl className="my-ticket__details">
                  <div><dt>Thời gian</dt><dd>{formatDateTime(t.workshop_start_at, false)}</dd></div>
                  <div><dt>Địa điểm</dt><dd>{t.workshop_location || 'Chưa cập nhật'}</dd></div>
                  <div><dt>Đăng ký lúc</dt><dd>{formatDateTime(t.registered_at, false)}</dd></div>
                </dl>

                <div className="my-ticket__actions">
                  {t.is_cancellable && (
                    <button
                      type="button"
                      className="btn-danger-outline"
                      onClick={() => {
                        setSelectedReg(t);
                        setCancelReason('Bận việc cá nhân đột xuất');
                        setShowCancelModal(true);
                      }}
                    >
                      Hủy vé
                    </button>
                  )}

                  {t.is_survey_available && (
                    <button
                      type="button"
                      className="home-page__primary-button"
                      onClick={() => {
                        setSelectedReg(t);
                        setShowSurveyModal(true);
                      }}
                    >
                      Đánh giá khảo sát
                    </button>
                  )}

                  <Link
                    to={`/workshops/${t.workshop_id}`}
                    className="btn-secondary"
                  >
                    Xem chi tiết
                  </Link>
                </div>
              </div>
              {t.qr_payload && (
                <div className="my-ticket__qr">
                  <p>Mã QR điểm danh</p>
                  <TicketQr payload={t.qr_payload} />
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Modal Hủy Vé */}
      <Modal
        isOpen={showCancelModal && !!selectedReg}
        onClose={() => !isProcessing && setShowCancelModal(false)}
        title="Xác nhận Hủy Vé Tham gia"
        subtitle={`Workshop: ${selectedReg?.workshop_title}`}
        size="md"
      >
        <form onSubmit={handleCancel}>
          <div className="form-group">
            <label>Lý do hủy vé *</label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy vé..."
              rows="3"
              required
            />
          </div>

          <div
            style={{
              display: 'flex',
              gap: '8px',
              padding: '12px 14px',
              borderRadius: '8px',
              background: '#fffbeb',
              color: '#92400e',
              fontSize: '13px',
              margin: '14px 0',
            }}
          >
            <svg style={{ width: '18px', height: '18px', flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>Khi bạn hủy vé chính thức, hệ thống sẽ tự động chuyển nhượng vị trí trống cho người đầu tiên trong Danh sách chờ.</span>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowCancelModal(false)}
              disabled={isProcessing}
            >
              Giữ lại vé
            </button>
            <button
              type="submit"
              className="btn-danger"
              disabled={isProcessing}
            >
              {isProcessing ? (
                <span className="btn-loading-wrapper">
                  <span className="mini-spinner" /> Đang hủy...
                </span>
              ) : (
                'Xác nhận Hủy vé'
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Khảo sát */}
      <Modal
        isOpen={showSurveyModal && !!selectedReg}
        onClose={() => !isProcessing && setShowSurveyModal(false)}
        title="Khảo sát và Đánh giá Workshop"
        subtitle={`Workshop: ${selectedReg?.workshop_title}`}
        size="md"
      >
        <form onSubmit={handleSurveySubmit}>
          <div className="form-group" style={{ margin: '8px 0 16px' }}>
            <label>Đánh giá mức độ hài lòng:</label>
            <div className="star-rating-selector" style={{ marginTop: '8px' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  className={`star-btn ${surveyRating >= star ? 'active' : ''}`}
                  onClick={() => setSurveyRating(star)}
                >
                  ★
                </button>
              ))}
              <span style={{ marginLeft: '10px', fontWeight: 'bold', color: 'var(--berry)' }}>{surveyRating}/5 sao</span>
            </div>
          </div>

          <div className="form-group">
            <label>Ý kiến nhận xét và Đóng góp:</label>
            <textarea
              value={surveyFeedback}
              onChange={(e) => setSurveyFeedback(e.target.value)}
              placeholder="Chia sẻ trải nghiệm học tập, sự tổ chức, diễn giả..."
              rows="4"
            />
          </div>

          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowSurveyModal(false)}
              disabled={isProcessing}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="home-page__primary-button"
              disabled={isProcessing}
            >
              {isProcessing ? (
                <span className="btn-loading-wrapper">
                  <span className="mini-spinner" /> Đang gửi...
                </span>
              ) : (
                'Gửi đánh giá'
              )}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

export default MyTicketsPage;
