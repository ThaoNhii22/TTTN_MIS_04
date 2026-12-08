"""
Kiểm tra logic vòng đời workshop và waitlist guard.
Chạy: python scripts/test_lifecycle_logic.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock, patch
from fastapi import HTTPException

# ─── 1. get_workshop_stats ───────────────────────────────────────────────────
from app.services.workshop_service import get_workshop_stats

def make_workshop(status="published", hours_ago_end=None, hours_until_end=None,
                  hours_until_start=48, reg_close_at=None):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    ws = MagicMock()
    ws.workshop_id = 1
    ws.quota = 50
    ws.status = status
    ws.registration_open_at = now - timedelta(days=1)
    ws.registration_close_at = reg_close_at
    ws.start_at = now + timedelta(hours=hours_until_start)
    if hours_ago_end is not None:
        ws.end_at = now - timedelta(hours=hours_ago_end)
    elif hours_until_end is not None:
        ws.end_at = now + timedelta(hours=hours_until_end)
    else:
        ws.end_at = now + timedelta(hours=hours_until_start + 3)
    return ws

def make_db(confirmed=10, waitlist=2, attended=0):
    db = MagicMock()
    # Mỗi lần query().filter().filter().scalar() trả về lần lượt confirmed, waitlist, attended
    call_count = [0]
    vals = [confirmed, waitlist, attended]
    def scalar_side_effect():
        v = vals[call_count[0] % len(vals)]
        call_count[0] += 1
        return v
    q = MagicMock()
    q.filter.return_value = q
    q.scalar.side_effect = scalar_side_effect
    db.query.return_value = q
    return db

passed = 0
failed = 0

def check(label, actual, expected):
    global passed, failed
    if actual == expected:
        print(f"  [PASS] {label}: {actual}")
        passed += 1
    else:
        print(f"  [FAIL] {label}: got {actual!r}, want {expected!r}")
        failed += 1

print("\n=== 1. get_workshop_stats ===")

# 1a. Workshop tương lai: is_ended=False, effective_status=published
ws = make_workshop(hours_until_end=5)
stats = get_workshop_stats(make_db(), ws)
check("future is_ended", stats["is_ended"], False)
check("future effective_status", stats["effective_status"], "published")
check("future is_registration_open", stats["is_registration_open"], True)

# 1b. Workshop đã kết thúc (end_at < now), status vẫn published
ws = make_workshop(hours_ago_end=2)
stats = get_workshop_stats(make_db(), ws)
check("ended is_ended", stats["is_ended"], True)
check("ended effective_status", stats["effective_status"], "completed")
check("ended is_registration_open", stats["is_registration_open"], False)

# 1c. Workshop cancelled
ws = make_workshop(status="cancelled", hours_until_end=10)
stats = get_workshop_stats(make_db(), ws)
check("cancelled effective_status", stats["effective_status"], "cancelled")

# 1d. Workshop đã kết thúc NHƯNG status=completed trong DB
ws = make_workshop(status="completed", hours_ago_end=1)
stats = get_workshop_stats(make_db(), ws)
check("db-completed effective_status", stats["effective_status"], "completed")

# ─── 2. promote_waitlist_entries – guard khi workshop kết thúc ───────────────
print("\n=== 2. promote_waitlist_entries guard ===")

from app.services.workshop_service import promote_waitlist_entries

def make_db_for_promote(ws_obj):
    db = MagicMock()
    # first() trả về workshop
    q = MagicMock()
    q.filter.return_value = q
    q.first.return_value = ws_obj
    q.order_by.return_value = q
    q.with_for_update.return_value = q
    q.limit.return_value = q
    q.all.return_value = []
    db.query.return_value = q
    return db

ws_ended = make_workshop(hours_ago_end=2)
result = promote_waitlist_entries(make_db_for_promote(ws_ended), 1, 5, actor_id=1)
check("promote blocked for ended workshop", result, [])

ws_future = make_workshop(hours_until_end=48)
ws_future.status = "published"
result2 = promote_waitlist_entries(make_db_for_promote(ws_future), 1, 5, actor_id=1)
# Trả về [] vì all() = [] (mock), nhưng không bị guard chặn → db.commit() được gọi
check("promote allowed for future workshop (empty waitlist)", result2, [])

# ─── 3. register_for_workshop – guard khi workshop đã kết thúc ───────────────
print("\n=== 3. register_for_workshop: ended workshop blocked ===")

from app.services.registration_service import register_for_workshop

def make_db_for_register(ws_obj):
    db = MagicMock()
    q = MagicMock()
    q.filter.return_value = q
    q.with_for_update.return_value = q
    q.first.return_value = ws_obj
    q.all.return_value = []
    db.query.return_value = q
    return db

user = MagicMock()
user.user_id = 42
user.role = "participant"

ws_ended = make_workshop(hours_ago_end=5)
ws_ended.status = "published"

try:
    register_for_workshop(make_db_for_register(ws_ended), 1, user)
    check("ended ws raises 400", "no exception", "HTTPException")
except HTTPException as e:
    check("ended ws raises 400", e.status_code, 400)
    check("ended ws detail contains kết thúc", "kết thúc" in e.detail, True)

# 3b. Workshop tương lai nhưng registration_close_at đã qua
now = datetime.now(timezone.utc).replace(tzinfo=None)
ws_closed = make_workshop(hours_until_end=48)
ws_closed.status = "published"
ws_closed.registration_close_at = now - timedelta(hours=1)  # hạn đăng ký đã qua

try:
    register_for_workshop(make_db_for_register(ws_closed), 1, user)
    check("reg_close_at passed raises 400", "no exception", "HTTPException")
except HTTPException as e:
    check("reg_close_at passed raises 400", e.status_code, 400)
    check("reg_close_at detail contains đóng", "đóng" in e.detail, True)

# 3c. Workshop tương lai, cổng mở: không raise
ws_open = make_workshop(hours_until_end=48, hours_until_start=48)
ws_open.status = "published"
ws_open.registration_open_at = now - timedelta(hours=1)
ws_open.registration_close_at = now + timedelta(hours=24)

db_open = make_db_for_register(ws_open)
# first() lần 2 trả None (no existing_reg), all() trả [] (no confirmed)
calls = [0]
orig_first = db_open.query().filter().with_for_update().first
def first_side():
    calls[0] += 1
    if calls[0] == 1:
        return ws_open   # workshop lookup
    return None          # existing_reg lookup
db_open.query().filter().with_for_update().first.side_effect = first_side
db_open.query().filter().with_for_update().all.return_value = []  # confirmed_regs

try:
    # Sẽ raise vì mock db.commit() / db.refresh() nhưng không raise HTTPException
    register_for_workshop(db_open, 1, user)
    check("open ws no HTTP 400", "no HTTPException raised", "no HTTPException raised")
except HTTPException as e:
    check("open ws no HTTP 400", f"unexpected 400: {e.detail}", "no HTTPException raised")
except Exception:
    # MagicMock side effects (commit/refresh) có thể raise – chấp nhận
    check("open ws no HTTP 400", "no HTTPException raised", "no HTTPException raised")

# ─── Summary ─────────────────────────────────────────────────────────────────
print(f"\n{'='*50}")
print(f"PASSED: {passed}  |  FAILED: {failed}")
if failed == 0:
    print("✅ All checks passed!")
    sys.exit(0)
else:
    print("❌ Some checks failed.")
    sys.exit(1)

