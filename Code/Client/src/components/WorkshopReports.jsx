import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/useToast';
import { formatDateTime } from '../utils/dateUtils';
import { exportWorkshopReports } from '../utils/exportWorkshopReports';
import { parseUtcDate } from '../utils/workshopStatus';
import './WorkshopReports.css';

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const ratingLevels = [5, 4, 3, 2, 1];
const emptyFilters = { workshop: '', from: '', to: '' };

function getLocalDateKey(value) {
  const date = parseUtcDate(value);
  if (!date) return null;
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function WorkshopReports({ reports }) {
  const [selectedId, setSelectedId] = useState(null);
  const [exportStatus, setExportStatus] = useState('idle');
  const [filters, setFilters] = useState(emptyFilters);
  const toast = useToast();
  const { workshop, from, to } = filters;
  const invalidRange = Boolean(from && to && from > to);
  const visibleReports = invalidRange ? [] : reports.filter((report) => {
    if (workshop && String(report.workshop_id) !== workshop) return false;
    if (!from && !to) return true;
    const endDate = getLocalDateKey(report.end_at);
    return endDate !== null && (!from || endDate >= from) && (!to || endDate <= to);
  });
  const selected = visibleReports.find((report) => report.workshop_id === selectedId) ?? visibleReports[0];

  const updateFilter = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  };

  const handleExport = async () => {
    setExportStatus('exporting');
    try {
      await exportWorkshopReports(visibleReports);
      setExportStatus('ready');
    } catch {
      setExportStatus('idle');
      toast.error('Không thể xuất báo cáo Excel. Vui lòng thử lại.');
    }
  };

  return (
    <section className="workshop-reports" aria-labelledby="workshop-reports-title">
      <header className="workshop-reports__heading">
        <div>
          <div className="workshop-reports__title">
            <h2 id="workshop-reports-title">Báo cáo sau sự kiện</h2>
            <span key={visibleReports.length} className="workshop-reports__count">{number.format(visibleReports.length)} workshop</span>
          </div>
          <p>Số đăng ký gồm cả vé chờ và vé đã hủy. Tỷ lệ vắng tính trên số vé chính thức.</p>
        </div>
        <div className="workshop-reports__export">
          <button type="button" className="btn-secondary workshop-reports__export-button" onClick={handleExport}
            disabled={exportStatus === 'exporting' || visibleReports.length === 0}>
            {exportStatus === 'exporting' && <span className="workshop-reports__spinner" aria-hidden="true" />}
            {exportStatus !== 'exporting' && <span className="workshop-reports__download-icon" aria-hidden="true">↓</span>}
            {exportStatus === 'exporting' ? 'Đang xuất Excel…' : 'Xuất Excel'}
          </button>
          <div role="status" className="workshop-reports__export-status">
            {exportStatus === 'ready' && <span><span aria-hidden="true">✓</span> Đã tạo file Excel</span>}
          </div>
        </div>
      </header>

      {reports.length > 0 && (
        <div className="workshop-reports__filters" role="group" aria-label="Lọc báo cáo">
          <label className="workshop-reports__workshop-filter">
            <span id="workshop-report-filter-label">Workshop</span>
            <select name="workshop" aria-labelledby="workshop-report-filter-label" value={workshop} onChange={updateFilter}>
              <option value="">Tất cả workshop</option>
              {reports.map((report) => (
                <option key={report.workshop_id} value={report.workshop_id}>
                  {report.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Kết thúc từ ngày
            <input name="from" type="date" value={from} onChange={updateFilter} aria-invalid={invalidRange} />
          </label>
          <label>
            Kết thúc đến ngày
            <input name="to" type="date" value={to} onChange={updateFilter} aria-invalid={invalidRange} />
          </label>
          <button type="button" className="btn-secondary" disabled={!workshop && !from && !to}
            onClick={() => setFilters(emptyFilters)}>
            Xóa bộ lọc
          </button>
        </div>
      )}

      {invalidRange ? (
        <p className="workshop-reports__filter-error" role="alert">Ngày bắt đầu khoảng lọc phải trước hoặc bằng ngày kết thúc.</p>
      ) : visibleReports.length === 0 ? (
        <p className="workshop-reports__empty" role="status">
          {reports.length === 0 ? 'Chưa có workshop nào đã kết thúc.' : 'Không có workshop phù hợp với bộ lọc.'}
        </p>
      ) : (
        <div className="workshop-reports__layout">
          <div className="workshop-reports__table-wrap">
            <table className="workshop-reports__table" role="table" aria-label="Kết quả theo từng workshop">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">Workshop</th>
                  <th scope="col" role="columnheader">Đăng ký</th>
                  <th scope="col" role="columnheader">Tham dự</th>
                  <th scope="col" role="columnheader">Tỷ lệ vắng</th>
                  <th scope="col" role="columnheader">Khảo sát</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {visibleReports.map((report) => (
                  <tr key={report.workshop_id} role="row" className={report === selected ? 'workshop-reports__selected' : ''}>
                    <th scope="row" role="rowheader">
                      <Link to={`/workshops/${report.workshop_id}`}>{report.title}</Link>
                      <small>{formatDateTime(report.end_at, false)}</small>
                    </th>
                    <td role="cell">
                      <span className="workshop-reports__mobile-label" aria-hidden="true">Đăng ký</span>
                      <strong>{number.format(report.registration_count)}</strong>
                      <small>{number.format(report.confirmed_count)} vé chính thức</small>
                    </td>
                    <td role="cell">
                      <span className="workshop-reports__mobile-label" aria-hidden="true">Tham dự</span>
                      <strong className="workshop-reports__attended">{number.format(report.attended_count)}</strong>
                    </td>
                    <td role="cell">
                      <span className="workshop-reports__mobile-label" aria-hidden="true">Tỷ lệ vắng</span>
                      {report.absence_rate === null ? <small>Chưa có vé</small> : (
                        <>
                          <strong>{number.format(report.absence_rate)}%</strong>
                          <small>{number.format(report.absent_count)} người vắng</small>
                        </>
                      )}
                    </td>
                    <td role="cell">
                      <span className="workshop-reports__mobile-label" aria-hidden="true">Khảo sát</span>
                      <button
                        type="button"
                        className="workshop-reports__survey-button"
                        aria-pressed={report === selected}
                        aria-controls="workshop-survey-results"
                        aria-label={`Xem khảo sát ${report.title}`}
                        onClick={() => setSelectedId(report.workshop_id)}
                      >
                        <strong>{report.average_rating === null ? 'Chưa có' : `${number.format(report.average_rating)} / 5`}</strong>
                        <small>{number.format(report.survey_count)} phản hồi</small>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <aside className="workshop-reports__survey" id="workshop-survey-results" aria-live="polite">
            <h3>Kết quả khảo sát</h3>
            <div className="workshop-reports__survey-content">
              <div className="workshop-reports__survey-summary" key={selected.workshop_id}>
                <p className="workshop-reports__survey-title">{selected.title}</p>
                {selected.survey_count > 0 && (
                  <div className="workshop-reports__score">
                    <strong>{number.format(selected.average_rating)} <small>/ 5</small></strong>
                    <span>{number.format(selected.survey_count)} phản hồi</span>
                  </div>
                )}
              </div>
              {selected.survey_count > 0 ? (
                <ul className="workshop-reports__ratings" aria-label="Phân bố điểm đánh giá">
                  {ratingLevels.map((rating) => {
                    const count = selected.rating_distribution[rating];
                    return (
                      <li key={rating}>
                        <span>{rating} sao</span>
                        <div className="workshop-reports__track" aria-hidden="true">
                          <div style={{ '--rating-share': count / selected.survey_count }} />
                        </div>
                        <strong>{number.format(count)}</strong>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="workshop-reports__empty">Chưa có phản hồi khảo sát.</p>}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

export default WorkshopReports;
