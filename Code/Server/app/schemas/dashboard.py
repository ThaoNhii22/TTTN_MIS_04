from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class WorkshopReport(BaseModel):
    workshop_id: int
    title: str
    end_at: datetime
    registration_count: int
    confirmed_count: int
    attended_count: int
    absent_count: int
    absence_rate: Optional[float]
    survey_count: int
    average_rating: Optional[float]
    rating_distribution: Dict[int, int]


class DashboardStatsResponse(BaseModel):
    total_workshops: int
    published_workshops: int
    draft_workshops: int
    pending_workshops: int
    completed_workshops: int
    cancelled_workshops: int
    total_registrations: int
    total_confirmed: int
    total_waitlist: int
    total_attended: int
    total_users: int
    average_fill_rate: float  # Tỷ lệ lấp đầy Quota (%)
    average_attendance_rate: float  # Tỷ lệ tham dự thực tế (%)
    average_satisfaction_score: float  # Điểm hài lòng trung bình (thang điểm 5)
    recent_workshops: List[Dict[str, Any]]
    workshop_reports: List[WorkshopReport]
