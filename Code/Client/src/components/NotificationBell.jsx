import { useEffect, useRef, useState } from 'react';
import { useNotifications } from '../context/NotificationsContext';

function NotificationBell() {
  const { notifications, markRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [showRead, setShowRead] = useState(false);
  const container = useRef(null);
  const button = useRef(null);
  const unreadCount = notifications.filter((notice) => !notice.read).length;
  const visible = notifications.filter((notice) => notice.read === showRead);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!container.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={container} className="notification-bell">
      <button
        ref={button}
        className="navbar__icon-button notification-bell__button"
        type="button"
        aria-label={unreadCount ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}
        aria-expanded={open}
        aria-controls="navbar-notifications"
        title="Thông báo"
        onClick={() => {
          if (!open) setShowRead(false);
          setOpen(!open);
        }}
      >
        <svg className="navbar__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" />
        </svg>
        {unreadCount > 0 && <span className="notification-bell__count" aria-hidden="true">{unreadCount}</span>}
      </button>

      <section id="navbar-notifications" className="notification-bell__panel" aria-label="Thông báo" hidden={!open}>
        <div className="notification-bell__heading">
          <h2>Thông báo</h2>
          <button type="button" disabled={unreadCount === 0} onClick={() => markRead()}>
            Đánh dấu tất cả đã đọc
          </button>
        </div>
        <div className="notification-bell__filters" role="group" aria-label="Trạng thái thông báo">
          <button type="button" aria-pressed={!showRead} onClick={() => setShowRead(false)}>Chưa đọc</button>
          <button type="button" aria-pressed={showRead} onClick={() => setShowRead(true)}>Đã đọc</button>
        </div>
        {visible.length ? (
          <ul className="notification-bell__list">
            {visible.map((notice) => (
              <li key={notice.id}>
                {notice.title && <strong>{notice.title}</strong>}
                <p>{notice.message}</p>
                {!notice.read && (
                  <button type="button" onClick={() => markRead(notice.id)}>Đánh dấu đã đọc</button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="notification-bell__empty" role="status">
            {showRead ? 'Chưa có thông báo đã đọc.' : 'Không có thông báo mới.'}
          </p>
        )}
      </section>
    </div>
  );
}

export default NotificationBell;
