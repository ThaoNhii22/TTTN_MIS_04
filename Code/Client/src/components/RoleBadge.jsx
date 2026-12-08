const labels = {
  admin: 'Quản trị viên',
  organizer: 'Ban tổ chức',
  participant: 'Người tham gia',
};

function RoleBadge({ role }) {
  return <span className={`role-badge role-badge--${role}`}>{labels[role] ?? 'Chưa xác định'}</span>;
}

export default RoleBadge;
