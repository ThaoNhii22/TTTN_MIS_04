import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AlertBanner from '../components/AlertBanner';
import ChristmasOrnament from '../components/ChristmasOrnament';
import PasswordField from '../components/ui/PasswordField';
import { ChristmasGiftSleigh } from '../components/ChristmasSleigh';
import { useAuth } from '../context/AuthContext';
import { formatErrorMessage } from '../utils/errorHandler';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const from = location.state?.from?.pathname || '/';

  const handleLogin = async (event) => {
    if (event) event.preventDefault();
    if (!email || !password) {
      setErrorMessage('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      console.error('Login error:', err);
      const msg = formatErrorMessage(err, 'Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.');
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-snow" aria-hidden="true">
        <span>❄</span><span>❅</span><span>❄</span><span>❅</span>
      </div>
      <div className="login-page__flight-path" aria-hidden="true">
        <div className="login-page__flight">
          <ChristmasGiftSleigh className="login-page__sleigh" />
        </div>
      </div>
      <div className="login-card">
        <svg className="login-card__lights" aria-hidden="true" focusable="false">
          <rect className="login-card__wire" />
          <rect className="login-card__bulbs login-card__bulbs--gold" pathLength="120" />
          <rect className="login-card__bulbs login-card__bulbs--rose" pathLength="120" />
          <rect className="login-card__bulbs login-card__bulbs--green" pathLength="120" />
        </svg>
        <div className="login-card__header">
          <div className="login-card__festive-logo">
            <div className="login-card__logo">
              W
              <svg className="login-card__santa-hat" viewBox="0 0 40 35" aria-hidden="true" focusable="false">
                <path d="M6 25c1-9 4-16 11-19 7-3 13 0 17 7l-5 4c-2-3-5-4-7-3 3 4 4 7 4 11Z" fill="#c73754" stroke="#97243d" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="M8 23c5-2 12-2 18 0 3 1 4 5 1 7-6-1-13-1-20 0-3-2-2-6 1-7Z" fill="#fff8e8" stroke="#ead7c3" strokeWidth="1.2" />
                <circle cx="33" cy="15" r="4.2" fill="#fff8e8" stroke="#ead7c3" strokeWidth="1.2" />
              </svg>
            </div>
            <ChristmasOrnament name="candy" label="Lắc kẹo Giáng Sinh" />
          </div>

          <h1>Đăng nhập</h1>

          <p>
            Hệ thống Quản lý Workshop Nội bộ
          </p>
        </div>

        {errorMessage && (
          <div style={{ marginBottom: '18px' }}>
            <AlertBanner
              type="error"
              message={errorMessage}
              onDismiss={() => setErrorMessage(null)}
            />
          </div>
        )}

        <form className="login-form" onSubmit={handleLogin}>
          <div className="form-group">
            <label htmlFor="email">Email tài khoản</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="user@workshop.edu.vn"
              required
              autoFocus
            />
          </div>

          <PasswordField
            id="password"
            label="Mật khẩu"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />

          <button className="login-button" type="submit" disabled={loading}>
            {loading ? (
              <span className="btn-loading-wrapper">
                <span className="mini-spinner" /> Đang xác thực...
              </span>
            ) : (
              'Đăng nhập'
            )}
          </button>
        </form>

        <div style={{ marginTop: '24px', padding: '12px', background: 'var(--surface-soft)', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '12px', color: 'var(--muted)', lineHeight: '1.5' }}>
          <strong>Tài khoản thử nghiệm mẫu:</strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
            <li>Admin: <code>admin@workshop.edu.vn</code> | Pass: <code>Admin@123</code></li>
            <li>Organizer: <code>organizer@workshop.edu.vn</code> | Pass: <code>Organizer@123</code></li>
            <li>Participant: <code>user@workshop.edu.vn</code> | Pass: <code>User@123</code></li>
          </ul>
        </div>
      </div>
    </main>
  );
}

export default LoginPage;
