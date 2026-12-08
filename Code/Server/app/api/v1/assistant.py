"""Ground Qwen's replies in account-scoped Workshop MIS facts."""
import json
from datetime import timedelta, timezone
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.v1.dashboard import get_workshop_reports
from app.core.config import settings
from app.core.database import get_db
from app.core.datetime_utils import get_now, to_utc
from app.core.deps import require_roles
from app.models.registration import Registration
from app.models.workshop import Workshop
from app.services.workshop_service import get_workshop_stats

router = APIRouter(prefix="/assistant", tags=["Trợ lý"])
PAGES = {
    "home": "Trang chủ: xem lịch sắp tới và lối tắt theo vai trò.",
    "catalog": "Workshop: tìm theo tiêu đề hoặc địa điểm, lọc Đang mở để xem workshop còn nhận đăng ký.",
    "detail": "Chi tiết workshop: xem lịch, địa điểm và trạng thái. Người tham gia có thể đăng ký khi cổng mở.",
    "tickets": "Vé của tôi: mở vé chính thức để xem mã QR, xem lịch sử hoặc gửi khảo sát khi đủ điều kiện.",
    "waitlist": "Waitlist: theo dõi vị trí của chính bạn; hệ thống đôn người chờ khi có chỗ.",
    "checkin": "Check-in QR: người tham gia quét mã sự kiện; ban tổ chức dùng máy quét hỗ trợ trong khung giờ điểm danh.",
    "manage": "Quản lý Workshop: lọc danh sách, tạo hoặc chỉnh bản nháp và gửi duyệt.",
    "dashboard": "Dashboard KPI: xem báo cáo sau sự kiện, lọc workshop và xuất Excel.",
    "profile": "Hồ sơ: xem tài khoản, chỉnh thông tin hoặc đổi mật khẩu.",
}


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1600)


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=600)
    workshop_id: int | None = Field(default=None, gt=0)
    page: str = Field(default="home", max_length=24)
    history: list[Turn] = Field(default_factory=list, max_length=8)


def local_time(value):
    return to_utc(value).astimezone(timezone(timedelta(hours=7))).strftime("%H:%M %d/%m/%Y")


def workshop_facts(db, ws, user):
    stats = get_workshop_stats(db, ws)
    facts = {
        "schedule": f"{ws.title}: bắt đầu {local_time(ws.start_at)}, kết thúc {local_time(ws.end_at)} (giờ Việt Nam).",
        "location": f"Địa điểm: {ws.location or 'chưa cập nhật'}.",
    }
    if user.role == "organizer":
        reports = get_workshop_reports(db, db.query(Workshop).filter_by(
            organizer_id=user.user_id, workshop_id=ws.workshop_id))
        if not reports:
            facts["report"] = "Workshop này chưa có báo cáo sau sự kiện."
        else:
            r = reports[0]
            rate = f"{r.absence_rate:g}% số vé chính thức" if r.absence_rate is not None else "chưa có vé chính thức để tính tỷ lệ"
            facts.update(
                registrations=f"{r.registration_count} lượt đăng ký, trong đó có {r.confirmed_count} vé chính thức.",
                attendance=f"{r.attended_count} người đã điểm danh. {r.absent_count} người vắng ({rate}).",
                survey=(f"{r.survey_count} phản hồi khảo sát, trung bình {format(r.average_rating, 'g').replace('.', ',')}/5."
                        if r.survey_count else "Chưa có phản hồi khảo sát."),
            )
            facts["event_summary"] = "\n".join(facts[k] for k in ("registrations", "attendance", "survey"))
    else:
        reg = db.query(Registration).filter_by(user_id=user.user_id, workshop_id=ws.workshop_id).first()
        if reg and reg.status in ("attended", "waitlist", "confirmed"):
            facts["my_ticket"] = {
                "attended": "Bạn đã có vé và đã điểm danh tại workshop này.",
                "confirmed": "Bạn đã có vé chính thức nên hệ thống chặn đăng ký trùng. Xem mã QR trong mục Vé của tôi.",
                "waitlist": f"Bạn đã có trong danh sách chờ, vị trí {reg.waitlist_position or 'chưa cập nhật'}.",
            }[reg.status]
        else:
            facts["my_ticket"] = "Tài khoản của bạn hiện chưa có vé hoạt động cho workshop này."
        if ws.status == "cancelled":
            availability = "Workshop đã bị hủy."
        elif stats["is_ended"] or ws.status == "completed":
            availability = "Workshop đã kết thúc và đã đóng đăng ký."
        elif stats["is_registration_open"]:
            availability = ("Vé chính thức đã hết; bạn có thể vào hàng chờ nếu chưa đăng ký."
                            if stats["is_full"] else f"Cổng đang mở, còn {ws.quota - stats['confirmed_count']} chỗ chính thức.")
        elif ws.registration_open_at and ws.registration_open_at > get_now():
            availability = f"Cổng mở lúc {local_time(ws.registration_open_at)} (giờ Việt Nam)."
        else:
            availability = "Cổng đăng ký đã đóng."
        facts["availability"] = availability
    return facts


@router.post("/chat")
def chat(body: Question, db: Session = Depends(get_db),
         user=Depends(require_roles(["participant", "organizer"]))):
    allowed = {"home", "catalog", "detail", "profile", "checkin"} | (
        {"manage", "dashboard"} if user.role == "organizer" else {"tickets", "waitlist"})
    facts = {key + "_help": PAGES[key] for key in sorted(allowed)}
    if not body.workshop_id and user.role == "participant" and body.page in ("home", "tickets", "waitlist"):
        counts = dict(db.query(Registration.status, func.count(Registration.registration_id))
                      .filter_by(user_id=user.user_id).group_by(Registration.status).all())
        facts["my_counts"] = (f"Tài khoản của bạn có {counts.get('confirmed', 0)} vé chính thức chưa điểm danh, "
                              f"{counts.get('waitlist', 0)} lượt đang chờ và {counts.get('attended', 0)} lượt đã tham dự.")
    if not body.workshop_id and user.role == "organizer" and body.page in ("home", "manage", "dashboard"):
        counts = dict(db.query(Workshop.status, func.count(Workshop.workshop_id))
                      .filter_by(organizer_id=user.user_id).group_by(Workshop.status).all())
        facts["my_workshops"] = (f"Bạn quản lý {sum(counts.values())} workshop, trong đó có "
                                 f"{counts.get('draft', 0)} bản nháp và {counts.get('pending', 0)} workshop chờ duyệt.")
    title = None
    if body.workshop_id:
        scope = db.query(Workshop).filter_by(workshop_id=body.workshop_id)
        if user.role == "organizer":
            scope = scope.filter_by(organizer_id=user.user_id)
        else:
            scope = scope.filter(Workshop.status.in_(("published", "completed", "cancelled")))
        ws = scope.first()
        if ws is None:
            raise HTTPException(404, "Workshop không có trong phạm vi trợ lý của tài khoản này.")
        title = ws.title
        facts.update(workshop_facts(db, ws, user))
    facts["clarify"] = ("Bạn chọn workshop trong khung trò chuyện để mình tra dữ liệu cụ thể nhé."
                        if title is None else "Bạn muốn mình tra thông tin nào của workshop này?")
    facts["unavailable"] = "Mình chưa có dữ liệu được phép dùng để trả lời câu hỏi đó."
    # The model understands the dialogue and composes a reply from verified statements.
    # Its output is never SQL, a URL, or executable tool instructions.
    schema = {"type": "object", "properties": {"facts": {"type": "array", "minItems": 1, "maxItems": 4,
              "items": {"type": "string", "enum": list(facts)}}}, "required": ["facts"]}
    messages = [
        {"role": "system", "content": "You are a Vietnamese workshop assistant. Answer the LAST question using the smallest set of relevant evidence keys. For a summary (tom tat, tong ket) select event_summary alone. For ratings or feedback select survey alone. For inability to register choose my_ticket and availability. For follow-ups use the earlier conversation only to resolve references. For how-to questions use the corresponding page help. Without a selected event use clarify for event-specific questions. For private data outside scope use unavailable. No unrelated keys."},
        {"role": "user", "content": json.dumps({"role": user.role, "page": body.page if body.page in allowed else "home",
            "workshop": title, "evidence": facts, "conversation": [h.model_dump() for h in body.history],
            "last_question": body.question}, ensure_ascii=False)},
    ]
    try:
        response = httpx.post(settings.OLLAMA_URL.rstrip("/") + "/api/chat", timeout=90,
            json={"model": settings.OLLAMA_MODEL, "messages": messages, "format": schema, "stream": False,
                  "think": False, "options": {"temperature": 0, "num_predict": 120, "num_ctx": 4096}})
        response.raise_for_status()
        keys = json.loads(response.json()["message"]["content"])["facts"]
        if not isinstance(keys, list) or not keys or any(k not in facts for k in keys):
            raise ValueError("Invalid model selection")
        if "event_summary" in keys:
            keys = ["event_summary"]
        answer = "\n".join(facts[k] for k in dict.fromkeys(keys))
    except (httpx.HTTPError, KeyError, ValueError, TypeError) as exc:
        raise HTTPException(503, "Mô hình AI đang bận hoặc chưa sẵn sàng. Bạn thử lại nhé.") from exc
    return {"answer": answer, "workshop_id": body.workshop_id, "model": settings.OLLAMA_MODEL}
