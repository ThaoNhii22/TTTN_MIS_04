from datetime import datetime, timezone
from typing import Optional, Tuple


def get_now() -> datetime:
    """Trả về thời gian UTC theo định dạng lưu trong cơ sở dữ liệu."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def to_utc(value: Optional[datetime]) -> Optional[datetime]:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def normalize_to_utc_naive(value: Optional[datetime]) -> Optional[datetime]:
    utc_value = to_utc(value)
    return utc_value.replace(tzinfo=None) if utc_value is not None else None


def is_within_window(
    start: Optional[datetime],
    end: Optional[datetime],
) -> Tuple[bool, bool, bool]:
    """Trả về (trong khoảng, trước giờ mở, sau giờ đóng) theo UTC."""
    now = get_now()
    start_utc = normalize_to_utc_naive(start)
    end_utc = normalize_to_utc_naive(end)
    before = start_utc is not None and now < start_utc
    after = end_utc is not None and now > end_utc
    return not before and not after, before, after
