import { useState } from 'react';
import AlertBanner from '../components/AlertBanner';
import ChristmasOrnament from '../components/ChristmasOrnament';
import ChristmasSnowcap from '../components/ChristmasSnowcap';
import RoleBadge from '../components/RoleBadge';
import PasswordField from '../components/ui/PasswordField';
import { useAuth } from '../context/AuthContext';
import { changePasswordApi } from '../services/auth';
import { formatErrorMessage } from '../utils/errorHandler';
import { formatDateTime } from '../utils/workshopStatus';

const statusLabels = {
  active: 'Đang hoạt động',
  inactive: 'Ngừng hoạt động',
  locked: 'Đã khóa',
};

function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [mode, setMode] = useState(null);
  const [email, setEmail] = useState(user.email);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const editing = mode === 'profile';
  const emailChanged = email.trim().toLowerCase() !== user.email.toLowerCase();

  function openForm(nextMode) {
    setFeedback(null);
    setEmail(user.email);
    setMode(nextMode === mode ? null : nextMode);
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const currentPassword = fields.get('currentPassword');
    const newPassword = fields.get('newPassword');
    if (!editing && newPassword !== fields.get('confirmPassword')) {
      setFeedback({ type: 'error', message: 'Mật khẩu xác nhận chưa khớp.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        const profile = { full_name: fields.get('fullName').trim() };
        if (emailChanged) {
          profile.email = email.trim().toLowerCase();
          profile.current_password = currentPassword;
        }
        await updateProfile(profile);
      } else {
        await changePasswordApi(currentPassword, newPassword);
      }
      setMode(null);
      setFeedback({ type: 'success', message: editing ? 'Đã cập nhật hồ sơ.' : 'Đã đổi mật khẩu.' });
    } catch (error) {
      setFeedback({ type: 'error', message: formatErrorMessage(error, 'Không thể lưu thay đổi.') });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="profile-page">
      <header className="christmas-banner profile-page__header">
        <ChristmasSnowcap />
        <div className="christmas-banner__title">
          <h1>Hồ sơ tài khoản</h1>
          <ChristmasOrnament name="hat" label="Lắc nón Noel" />
        </div>
      </header>
      <dl className="profile-page__details">
        <div>
          <dt>Họ và tên</dt>
          <dd>{user.full_name}</dd>
        </div>
        <div>
          <dt>Email đăng nhập</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>Vai trò</dt>
          <dd><RoleBadge role={user.role} /></dd>
        </div>
        <div>
          <dt>Trạng thái</dt>
          <dd>{statusLabels[user.status] ?? 'Chưa xác định'}</dd>
        </div>
        <div>
          <dt>Ngày tạo tài khoản</dt>
          <dd>{user.created_at ? formatDateTime(user.created_at) : '—'}</dd>
        </div>
      </dl>
      <div className="profile-page__actions">
        <button className="btn-secondary" type="button" disabled={saving} aria-expanded={editing}
          onClick={() => openForm('profile')}>
          Chỉnh sửa hồ sơ
        </button>
        <button className="btn-secondary" type="button" disabled={saving} aria-expanded={mode === 'password'}
          onClick={() => openForm('password')}>
          Đổi mật khẩu
        </button>
      </div>
      {feedback && <AlertBanner {...feedback} onDismiss={() => setFeedback(null)} />}
      {mode && (
        <form key={mode} className="profile-page__form" onSubmit={save}
          aria-label={editing ? 'Chỉnh sửa hồ sơ' : 'Đổi mật khẩu'}>
          {editing && (
            <>
              <label className="form-group">
                Họ và tên
                <input name="fullName" autoComplete="name" defaultValue={user.full_name} minLength={2} maxLength={100} required />
              </label>
              <label className="form-group">
                Email đăng nhập
                <input name="email" type="email" autoComplete="username" value={email}
                  onChange={(event) => setEmail(event.target.value)} maxLength={255} required />
              </label>
            </>
          )}
          {(!editing || emailChanged) && (
            <PasswordField
              id="profile-current-password"
              label={editing ? 'Mật khẩu hiện tại để xác nhận đổi email' : 'Mật khẩu hiện tại'}
              visibilityLabel="mật khẩu hiện tại"
              name="currentPassword"
              autoComplete="current-password"
              required
            />
          )}
          {!editing && (
            <>
              <PasswordField
                id="profile-new-password"
                label="Mật khẩu mới"
                name="newPassword"
                autoComplete="new-password"
                hint="Ít nhất 8 ký tự."
                minLength={8}
                maxLength={72}
                required
              />
              <PasswordField
                id="profile-confirm-password"
                label="Xác nhận mật khẩu mới"
                visibilityLabel="mật khẩu xác nhận"
                name="confirmPassword"
                autoComplete="new-password"
                required
              />
            </>
          )}
          <div className="profile-page__actions">
            <button type="submit" className="home-page__primary-button" disabled={saving}>
              {saving ? 'Đang lưu…' : editing ? 'Lưu hồ sơ' : 'Lưu mật khẩu'}
            </button>
            <button type="button" className="btn-secondary" disabled={saving} onClick={() => openForm(null)}>
              Hủy
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default ProfilePage;
