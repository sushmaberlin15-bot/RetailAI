
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from .database import get_db
from .models import ActivityLog

router = APIRouter(
    prefix="/api/activity-logs",
    tags=["Activity History"]
)


@router.get("/")
def get_activity_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db)
):
    logs = (
        db.query(ActivityLog)
        .order_by(ActivityLog.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    total = db.query(ActivityLog).count()

    return {
        "total": total,
        "logs": [
            {
                "id": log.id,
                "user_id": log.user_id,
                "username": log.username,
                "user_role": log.user_role,
                "action": log.action,
                "module": log.module,
                "description": log.description,
                "created_at": log.created_at.isoformat()
            }
            for log in logs
        ]
    }
