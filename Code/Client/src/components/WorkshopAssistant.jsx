import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getWorkshops } from '../services/workshopService';
import api from '../services/api';
import './WorkshopAssistant.css';

const pages = {
  '/': ['home', 'Ở trang chủ mình có thể làm gì?'],
  '/workshops': ['catalog', 'Làm sao tìm workshop còn mở đăng ký?'],
  '/my-tickets': ['tickets', 'Tìm mã QR trên vé ở đâu?'],
  '/waitlist': ['waitlist', 'Khi nào mình được lên vé chính thức?'],
  '/check-in': ['checkin', 'Ở trang này mình điểm danh thế nào?'],
  '/profile': ['profile', 'Mình đổi mật khẩu ở đâu?'],
  '/organizer/workshops': ['manage', 'Mình gửi workshop đi xét duyệt thế nào?'],
  '/dashboard': ['dashboard', 'Tóm tắt kết quả sau sự kiện'],
};

function SnowFriend() {
  return <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
    <circle cx="32" cy="37" r="21" fill="#fff8e9"/>
    <path d="M12 25Q16 3 34 7q9 1 16 14l-9-3 1 7Z" fill="#c54961"/>
    <path d="M13 25q15-6 31 0" fill="none" stroke="#ffecc9" strokeWidth="6" strokeLinecap="round"/>
    <circle cx="50" cy="21" r="4" fill="#fff3db"/>
    <g fill="#482334"><circle cx="24" cy="34" r="2"/><circle cx="39" cy="34" r="2"/></g>
    <path d="m31 36 7 2-8 2Z" fill="#e99855"/>
    <path d="M26 43q5 5 11 0" fill="none" stroke="#743648" strokeWidth="2" strokeLinecap="round"/>
    <path d="M16 51q16 8 32-1" fill="none" stroke="#aa3955" strokeWidth="6" strokeLinecap="round"/>
  </svg>;
}

export default function WorkshopAssistant({ role }) {
  const { pathname } = useLocation();
  const detail = pathname.match(/^\/workshops\/(\d+)\/?$/);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const [options, setOptions] = useState([]);
  const [loadError, setLoadError] = useState(false);
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef(null);
  const trigger = useRef(null);
  const id = detail?.[1] || selected;
  const page = detail ? 'detail' : (pages[pathname]?.[0] || 'home');
  const suggestion = detail ? (role === 'organizer' ? 'Tóm tắt kết quả sau sự kiện' : 'Vì sao mình chưa đăng ký được?') : pages[pathname]?.[1];
  const title = options.find(ws => String(ws.workshop_id) === id)?.title;
  const visible = turns.filter(t => t.id === id);

  useEffect(() => {
    if (!open) return;
    let active = true;
    getWorkshops(role === 'organizer' ? { my_organized: true } : {}).then(rows => {
      if (active) { setOptions(rows); setLoadError(false); }
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [open, role]);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'nearest' });
  }, [open, turns, busy, id]);

  async function ask(text) {
    if (busy || !text.trim()) return;
    setBusy(true);
    setError('');
    setSelected(id);
    const content = text.trim();
    const userTurn = { id, role: 'user', content };
    setTurns(previous => [...previous.slice(-39), userTurn]);
    setQuestion('');
    try {
      const result = await api.post('/assistant/chat', { question: content, page,
        workshop_id: id ? Number(id) : null,
        history: visible.slice(-8).map(({role, content}) => ({role, content})),
      });
      setTurns(previous => [...previous, {id, role: 'assistant', content: result.data.answer}]);
    } catch (err) {
      setError(err.response?.data?.detail || 'Chưa kết nối được trợ lý. Bạn thử lại nhé.');
      setQuestion(content);
    } finally { setBusy(false); }
  }

  function close() { setOpen(false); trigger.current?.focus(); }
  return <aside className="ws-assistant" aria-label="Trợ lý Workshop" onKeyDown={e => { if (open && e.key === 'Escape') close(); }}>
    {open && <section id="ws-chat" className="ws-assistant__panel" aria-label="Trò chuyện">
      <header><div><h2>Bé Tuyết</h2><small>Trợ lý Workshop · AI cục bộ</small></div>
        <button type="button" onClick={close} aria-label="Đóng trò chuyện">×</button></header>
      <div className="ws-assistant__context">
        {detail ? <strong>{title || 'Workshop #' + id}</strong> : <label>Workshop đang hỏi
          <select value={id} disabled={busy} onChange={e => { setSelected(e.target.value); setError(''); }}>
            <option value="">Hướng dẫn trang này</option>
            {options.map(w => <option key={w.workshop_id} value={w.workshop_id}>{w.title}</option>)}
          </select></label>}
        {loadError && <small>Chưa tải được danh sách workshop.</small>}
      </div>
      <div className="ws-assistant__thread" role="log" aria-live="polite">
        {suggestion && <button className="ws-assistant__suggestion" disabled={busy} onClick={() => ask(suggestion)}>{suggestion}</button>}
        {visible.map((t,i) => <p key={i} className={'ws-assistant__bubble ws-assistant__bubble--'+t.role}><b>{t.role === 'user' ? 'Bạn' : 'Bé Tuyết'}</b>{t.content}</p>)}
        {busy && <p role="status">Bé Tuyết đang tra cứu…</p>}
        {error && <p role="alert">{error}</p>}<div ref={end}/>
      </div>
      <form onSubmit={e => { e.preventDefault(); ask(question); }}>
        <input aria-label="Câu hỏi cho Bé Tuyết" placeholder="Hỏi Bé Tuyết…" value={question} maxLength={600} onChange={e => setQuestion(e.target.value)}/>
        <button type="submit" disabled={busy || !question.trim()}>Gửi</button>
      </form>
    </section>}
    <button ref={trigger} className="ws-assistant__trigger" type="button" aria-controls="ws-chat" aria-expanded={open} aria-label="Hỏi Bé Tuyết" title="Hỏi Bé Tuyết" onClick={() => setOpen(!open)}><SnowFriend/></button>
  </aside>;
}
