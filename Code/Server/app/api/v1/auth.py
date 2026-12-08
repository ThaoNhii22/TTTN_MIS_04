from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.audit import log_audit_action
from app.core.database import get_db
from app.core.deps import get_client_ip, get_current_user
from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.user import User
from app.schemas.user import LoginRequest, PasswordChange, ProfileUpdate, TokenResponse, UserResponse

router = APIRouter(prefix="/auth", tags=["Xác thực & Phiên làm việc (Auth)"])


@router.post("/login", response_model=TokenResponse, summary="UC-01: Đăng nhập hệ thống")
def login(login_in: LoginRequest, db: Session = Depends(get_db)):
    """
    Use Case 01: Đăng nhập hệ thống nội bộ
    Xác thực Email và Mật khẩu, trả về Access Token JWT và thông tin vai trò.
    """
    user = db.query(User).filter(User.email == login_in.email.strip().lower()).first()
    if not user or not verify_password(login_in.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email hoặc mật khẩu không chính xác.",
        )

    if user.status == "locked":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên.",
        )
    if user.status == "inactive":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tài khoản chưa được kích hoạt.",
        )

    access_token = create_access_token(subject=user.user_id)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


@router.post("/logout", summary="UC-02: Đăng xuất")
def logout(current_user: User = Depends(get_current_user)):
    """
    Use Case 02: Đăng xuất khỏi hệ thống
    """
    return {"message": "Đăng xuất thành công."}


@router.get("/me", response_model=UserResponse, summary="Lấy thông tin tài khoản hiện tại")
def get_current_user_info(current_user: User = Depends(get_current_user)):
    """
    Lấy thông tin profile, vai trò và trạng thái của người dùng đang đăng nhập.
    """
    return current_user


@router.patch("/me", response_model=UserResponse, summary="Chỉnh sửa hồ sơ cá nhân")
def update_profile(
    profile: ProfileUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    name = profile.full_name.strip()
    if not 2 <= len(name) <= 100:
        raise HTTPException(status_code=400, detail="Họ và tên cần từ 2 đến 100 ký tự.")

    changes = {}
    if name != current_user.full_name:
        changes["full_name"] = name
    email = profile.email.lower() if profile.email is not None else None
    if email is not None and email != current_user.email:
        if len(email) > 255:
            raise HTTPException(status_code=400, detail="Email không được dài quá 255 ký tự.")
        if profile.current_password is None or not verify_password(
            profile.current_password.get_secret_value(), current_user.password_hash
        ):
            raise HTTPException(status_code=400, detail="Mật khẩu hiện tại không chính xác.")
        changes["email"] = email
    if not changes:
        return current_user

    account = db.query(User).filter(User.user_id == current_user.user_id, User.status == "active")
    if "email" in changes:
        account = account.filter(User.password_hash == current_user.password_hash)
    try:
        updated = account.update(changes, synchronize_session=False)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email này đã được sử dụng.") from None
    if updated != 1:
        raise HTTPException(status_code=409, detail="Tài khoản đã thay đổi. Vui lòng thử lại.")
    log_audit_action(
        db, current_user.user_id, "UPDATE_PROFILE", "Users", current_user.user_id,
        new_value=changes, ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(current_user)
    return current_user


@router.put("/me/password", status_code=204, summary="Đổi mật khẩu cá nhân")
def change_password(
    passwords: PasswordChange,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    new_password = passwords.new_password.get_secret_value()
    if len(new_password) < 8 or len(new_password.encode("utf-8")) > 72 or not new_password.strip():
        raise HTTPException(status_code=400, detail="Mật khẩu mới cần ít nhất 8 ký tự và tối đa 72 byte.")
    old_hash = current_user.password_hash
    if not verify_password(passwords.current_password.get_secret_value(), old_hash):
        raise HTTPException(status_code=400, detail="Mật khẩu hiện tại không chính xác.")
    if verify_password(new_password, old_hash):
        raise HTTPException(status_code=400, detail="Mật khẩu mới phải khác mật khẩu hiện tại.")
    updated = db.query(User).filter(
        User.user_id == current_user.user_id, User.status == "active", User.password_hash == old_hash
    ).update({"password_hash": get_password_hash(new_password)}, synchronize_session=False)
    if updated != 1:
        raise HTTPException(status_code=409, detail="Tài khoản đã thay đổi. Vui lòng thử lại.")
    log_audit_action(
        db, current_user.user_id, "CHANGE_PASSWORD", "Users", current_user.user_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return Response(status_code=204)
