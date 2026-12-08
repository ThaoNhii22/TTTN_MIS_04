import { useId } from 'react';

const scheduleGroups = [
  {
    name: 'event',
    label: 'Lịch sự kiện',
    fields: [['start_at', 'Bắt đầu sự kiện'], ['end_at', 'Kết thúc sự kiện']],
  },
  {
    name: 'registration',
    label: 'Thời gian đăng ký',
    fields: [['registration_open_at', 'Mở đăng ký'], ['registration_close_at', 'Đóng đăng ký']],
  },
  {
    name: 'checkin',
    label: 'Khung giờ check-in',
    fields: [['checkin_start_at', 'Mở cổng check-in'], ['checkin_end_at', 'Đóng cổng check-in']],
  },
];

function WorkshopDraftFields({ data, onChange }) {
  const checkinErrorId = useId();
  const startHintId = useId();
  const checkinEndsLate = Boolean(data.checkin_end_at && data.end_at
    && new Date(data.checkin_end_at) > new Date(data.end_at));

  return (
    <div className="workshop-draft__sections">
      <fieldset className="workshop-draft__group workshop-draft__group--info">
        <legend>Thông tin workshop</legend>
        <label className="workshop-draft__field">
          <span>Tiêu đề workshop <span aria-hidden="true">*</span></span>
          <input type="text" name="title" value={data.title} onChange={onChange} required
            placeholder="Ví dụ: Thực hành Power BI" />
        </label>
        <label className="workshop-draft__field">
          <span>Mô tả chi tiết</span>
          <textarea name="description" value={data.description} onChange={onChange} rows={3}
            placeholder="Nội dung, mục tiêu và những gì người tham gia cần chuẩn bị." />
        </label>
        <label className="workshop-draft__field">
          <span>Địa điểm tổ chức <span aria-hidden="true">*</span></span>
          <input type="text" name="location" value={data.location} onChange={onChange} required />
        </label>
        <label className="workshop-draft__field workshop-draft__field--quota">
          <span>Số chỗ tối đa <span aria-hidden="true">*</span></span>
          <input type="number" name="quota" min="1" value={data.quota} onChange={onChange} required />
        </label>
      </fieldset>

      <div className="workshop-draft__schedule">
        {scheduleGroups.map(({ name, label, fields }) => (
          <fieldset key={name} className={`workshop-draft__group workshop-draft__group--${name}`}>
            <legend>{label}</legend>
            <div className="workshop-draft__time-fields">
              {fields.map(([field, fieldLabel]) => {
                const checkinClose = field === 'checkin_end_at';
                const invalid = checkinClose && checkinEndsLate;
                return (
                  <label key={field} className="workshop-draft__field">
                    <span>{fieldLabel} <span aria-hidden="true">*</span></span>
                    <input type="datetime-local" name={field} value={data[field]} onChange={onChange} required
                      max={checkinClose ? data.end_at || undefined : undefined}
                      aria-invalid={invalid || undefined}
                      aria-describedby={field === 'start_at' ? startHintId : invalid ? checkinErrorId : undefined} />
                  </label>
                );
              })}
            </div>
            {name === 'event' && (
              <p className="workshop-draft__hint" id={startHintId}>
                Đổi ngày bắt đầu sẽ dời cả lịch. Giờ của từng mốc vẫn giữ nguyên.
              </p>
            )}
            {name === 'checkin' && checkinEndsLate && (
              <p className="workshop-draft__error" id={checkinErrorId} role="alert">
                Giờ đóng cổng check-in phải trước hoặc bằng giờ kết thúc sự kiện.
              </p>
            )}
          </fieldset>
        ))}
      </div>
    </div>
  );
}

export default WorkshopDraftFields;
