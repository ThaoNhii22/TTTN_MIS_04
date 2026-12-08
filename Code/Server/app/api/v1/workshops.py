from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.datetime_utils import to_utc
from app.core.deps import (
    get_client_ip,
    get_current_user,
    get_optional_current_user,
    require_roles,
    verify_workshop_organizer_or_admin,
)
from app.models.user import User
from app.models.workshop import Workshop
from app.schemas.workshop import (
    WorkshopCancel,
    WorkshopCreate,
    WorkshopDetailResponse,
    WorkshopResponse,
    WorkshopReview,
    WorkshopUpdate,
)
from app.services.workshop_service import (
    cancel_workshop,
    create_workshop,
    get_workshop_stats,
    registration_lock,
    review_workshop,
    submit_workshop_for_approval,
    update_workshop,
)

router = APIRouter(prefix="/workshops", tags=["Quản lý Workshop (Workshops)"])


def can_manage_workshop(user: Optional[User], workshop: Workshop) -> bool:
    return user is not None and user.status == "active" and (
        user.role == "admin" or (user.role == "organizer" and workshop.organizer_id == user.user_id)
    )


def format_workshop_response(db: Session, workshop: Workshop, viewer: Optional[User] = None) -> Dict[str, Any]:
    stats = get_workshop_stats(db, workshop)
    return {
        "workshop_id": workshop.workshop_id,
        "organizer_id": workshop.organizer_id,
        "title": workshop.title,
        "description": workshop.description,
        "location": workshop.location,
        "start_at": to_utc(workshop.start_at),
        "end_at": to_utc(workshop.end_at),
        "registration_open_at": to_utc(workshop.registration_open_at),
        "registration_close_at": to_utc(workshop.registration_close_at),
        "quota": workshop.quota,
        "checkin_code": workshop.checkin_code if can_manage_workshop(viewer, workshop) else None,
        "checkin_start_at": to_utc(workshop.checkin_start_at),
        "checkin_end_at": to_utc(workshop.checkin_end_at),
        "status": workshop.status,
        "cancel_reason": workshop.cancel_reason,
        "rejection_reason": workshop.rejection_reason,
        "created_at": to_utc(workshop.created_at),
        "updated_at": to_utc(workshop.updated_at),
        "confirmed_count": stats["confirmed_count"],
        "waitlist_count": stats["waitlist_count"],
        "attended_count": stats["attended_count"],
        "is_full": stats["is_full"],
        "is_registration_open": stats["is_registration_open"],
        "is_ended": stats["is_ended"],
        "is_started": stats["is_started"],
        "effective_status": stats["effective_status"],
    }


@router.get(
    "",
    response_model=List[WorkshopResponse],
    summary="UC-08: Xem danh sách Workshop",
)
def list_workshops(
    response: Response,
    status_filter: Optional[str] = Query(None, alias="status", description="Lọc theo trạng thái: published, draft, pending, cancelled, completed"),
    search: Optional[str] = Query(None, description="Tìm kiếm theo tiêu đề hoặc địa điểm"),
    my_organized: bool = Query(False, description="Chỉ lấy Workshop do mình tổ chức (dành cho Organizer)"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    Use Case 08: Xem danh sách Workshop.
    - Participant: mặc định xem các workshop 'published'.
    - Organizer: có thể xem workshop do mình tổ chức hoặc tất cả.
    - Admin: xem toàn bộ workshop.
    """
    response.headers["Cache-Control"] = "private, no-store"
    if current_user is not None and current_user.status != "active":
        current_user = None
    query = db.query(Workshop)

    if my_organized and current_user and current_user.role in ("organizer", "admin"):
        query = query.filter(Workshop.organizer_id == current_user.user_id)
        if status_filter:
            query = query.filter(Workshop.status == status_filter)
    elif not current_user or current_user.role == "participant":
        # Khách và Participant CHỈ ĐƯỢC XEM các Workshop đã công bố (published) hoặc đã kết thúc (completed)
        public_statuses = ["published", "completed"]
        if status_filter:
            if status_filter not in public_statuses:
                # Cố tình lọc draft hoặc pending -> Chặn, trả về danh sách rỗng
                query = query.filter(False)
            else:
                query = query.filter(Workshop.status == status_filter)
        else:
            query = query.filter(Workshop.status.in_(public_statuses))
    elif current_user.role == "organizer":
        # Organizer: xem sự kiện của mình (mọi trạng thái) hoặc sự kiện công khai của người khác
        if status_filter:
            query = query.filter(
                ((Workshop.organizer_id == current_user.user_id) & (Workshop.status == status_filter))
                | ((Workshop.organizer_id != current_user.user_id) & (Workshop.status.in_(["published", "completed"])) & (Workshop.status == status_filter))
            )
        else:
            query = query.filter(
                (Workshop.organizer_id == current_user.user_id)
                | (Workshop.status.in_(["published", "completed"]))
            )
    else:
        # Admin: Xem toàn bộ các Workshop trên hệ thống
        if status_filter:
            query = query.filter(Workshop.status == status_filter)

    if search:
        kw = f"%{search.strip()}%"
        query = query.filter((Workshop.title.ilike(kw)) | (Workshop.location.ilike(kw)))

    workshops = query.order_by(Workshop.start_at.desc()).all()
    return [format_workshop_response(db, w, current_user) for w in workshops]


@router.get(
    "/{workshop_id}",
    response_model=WorkshopDetailResponse,
    summary="Xem chi tiết Workshop",
)
def get_workshop_detail(
    workshop_id: int,
    response: Response,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    workshop = db.query(Workshop).filter(Workshop.workshop_id == workshop_id).first()
    if not workshop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workshop không tồn tại.")

    # BR-07, BR-08, UC-08: Khách và Participant không được xem Workshop nháp hoặc đang chờ duyệt
    if workshop.status in ("draft", "pending") and not can_manage_workshop(current_user, workshop):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bạn không có quyền xem thông tin Workshop đang ở trạng thái Nháp hoặc Chờ duyệt.",
        )

    response.headers["Cache-Control"] = "private, no-store"
    data = format_workshop_response(db, workshop, current_user)
    data["organizer"] = workshop.organizer
    return data


@router.post(
    "",
    response_model=WorkshopResponse,
    status_code=status.HTTP_201_CREATED,
    summary="UC-03: Tạo Workshop mới (Organizer)",
    dependencies=[Depends(require_roles(["organizer", "admin"]))],
)
def create_new_workshop(
    workshop_in: WorkshopCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["organizer", "admin"])),
):
    """
    Use Case 03: Người tổ chức tạo Workshop mới trên hệ thống (Khởi tạo ở trạng thái Nháp - BR-07).
    """
    workshop = create_workshop(
        db=db,
        workshop_in=workshop_in,
        organizer_id=current_user.user_id,
        ip_address=get_client_ip(request),
    )
    return format_workshop_response(db, workshop, current_user)


@router.put(
    "/{workshop_id}",
    response_model=WorkshopResponse,
    summary="UC-04: Chỉnh sửa Workshop (Organizer)",
)
def edit_workshop(
    workshop_id: int,
    update_in: WorkshopUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    workshop: Workshop = Depends(verify_workshop_organizer_or_admin),
):
    """
    Use Case 04: Chỉnh sửa thông tin Workshop.
    Bắt buộc kiểm tra quyền sở hữu workshop.organizer_id == current_user.user_id (Bỏ qua với Admin).
    Kiểm soát thay đổi Quota theo BR-12.
    """
    with registration_lock:
        updated = update_workshop(
            db=db,
            workshop=workshop,
            update_in=update_in,
            actor=current_user,
            ip_address=get_client_ip(request),
        )
    return format_workshop_response(db, updated, current_user)


@router.post(
    "/{workshop_id}/submit",
    response_model=WorkshopResponse,
    summary="UC-05: Gửi Workshop để phê duyệt (Organizer)",
)
def submit_workshop(
    workshop_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    workshop: Workshop = Depends(verify_workshop_organizer_or_admin),
):
    """
    Use Case 05: Gửi Workshop đã hoàn thiện (draft) đến Quản trị viên để xét duyệt (pending).
    Bắt buộc kiểm tra quyền sở hữu.
    """
    submitted = submit_workshop_for_approval(
        db=db,
        workshop=workshop,
        actor=current_user,
        ip_address=get_client_ip(request),
    )
    return format_workshop_response(db, submitted, current_user)


@router.post(
    "/{workshop_id}/review",
    response_model=WorkshopResponse,
    summary="UC-06: Xét duyệt Workshop (Admin)",
    dependencies=[Depends(require_roles(["admin"]))],
)
def review_workshop_endpoint(
    workshop_id: int,
    review_in: WorkshopReview,
    request: Request,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_roles(["admin"])),
):
    """
    Use Case 06: Quản trị viên kiểm tra và phê duyệt/từ chối Workshop (BR-06).
    Nếu duyệt: Chuyển 'published', gán registration_open_at = thời điểm hiện tại.
    Nếu từ chối: Chuyển 'draft', lưu rejection_reason.
    """
    workshop = db.query(Workshop).filter(Workshop.workshop_id == workshop_id).first()
    if not workshop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workshop không tồn tại.")

    reviewed = review_workshop(
        db=db,
        workshop=workshop,
        review_in=review_in,
        admin_user=current_admin,
        ip_address=get_client_ip(request),
    )
    return format_workshop_response(db, reviewed, current_admin)


@router.post(
    "/{workshop_id}/cancel",
    response_model=WorkshopResponse,
    summary="UC-07 & UC-21: Hủy Workshop (Organizer / Admin)",
)
def cancel_workshop_endpoint(
    workshop_id: int,
    cancel_in: WorkshopCancel,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    workshop: Workshop = Depends(verify_workshop_organizer_or_admin),
):
    """
    Use Case 07 & 21: Hủy sự kiện.
    - Organizer hủy sự kiện của mình (kiểm tra ownership) -> Ghi Audit Log CANCEL_BY_ORGANIZER.
    - Admin cưỡng chế hủy sự kiện (bỏ qua check ownership) -> Ghi Audit Log FORCE_CANCEL_BY_ADMIN.
    - BR-13 Cascading: Tự động hủy toàn bộ Registrations liên quan.
    """
    with registration_lock:
        cancelled = cancel_workshop(
            db=db,
            workshop=workshop,
            cancel_reason=cancel_in.cancel_reason,
            actor=current_user,
            ip_address=get_client_ip(request),
        )
    return format_workshop_response(db, cancelled, current_user)
