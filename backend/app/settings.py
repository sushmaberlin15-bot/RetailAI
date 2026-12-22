import os
import sqlite3
import tempfile
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy.orm import Session
from starlette.background import BackgroundTask

from .database import get_db, BASE_DIR
from .models import RetailSettings

router = APIRouter(
    prefix="/api/settings",
    tags=["Application Settings"]
)


class SettingsUpdate(BaseModel):
    store_name: str = Field(default="My Retail Store", min_length=1, max_length=150)
    owner_name: str = Field(default="", max_length=100)
    email: str = Field(default="", max_length=150)
    phone: str = Field(default="", max_length=30)
    address: str = Field(default="", max_length=300)

    low_stock_alert: bool = True
    out_of_stock_alert: bool = True
    purchase_order_alert: bool = True
    forecast_alert: bool = True

    currency: str = "INR"
    date_format: str = "YYYY-MM-DD"
    time_format: str = "24-hour"

    default_reorder_level: int = Field(default=10, ge=0)
    supplier_lead_time: int = Field(default=7, ge=1)
    stock_warning_percentage: int = Field(default=20, ge=1, le=100)


class SettingsResponse(SettingsUpdate):
    id: int

    model_config = ConfigDict(from_attributes=True)


def get_or_create_settings(db: Session):
    settings = db.query(RetailSettings).filter(
        RetailSettings.id == 1
    ).first()

    if not settings:
        settings = RetailSettings(id=1)
        db.add(settings)
        db.commit()
        db.refresh(settings)

    return settings


@router.get("/", response_model=SettingsResponse)
def get_settings(db: Session = Depends(get_db)):
    return get_or_create_settings(db)


@router.put("/", response_model=SettingsResponse)
def update_settings(
    data: SettingsUpdate,
    db: Session = Depends(get_db)
):
    settings = get_or_create_settings(db)

    values = data.model_dump()

    for key, value in values.items():
        if key.endswith("_alert"):
            value = 1 if value else 0

        setattr(settings, key, value)

    db.commit()
    db.refresh(settings)

    return settings


@router.get("/health")
def settings_health():
    return {
        "application": "RetailAI",
        "backend": "Healthy",
        "database": "SQLite",
        "checked_at": datetime.now().isoformat()
    }


@router.get("/backup")
def download_database_backup():
    database_path = BASE_DIR / "retailai.db"

    if not database_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Database file not found"
        )

    backup_name = (
        f"RetailAI_Backup_"
        f"{datetime.now().strftime('%Y%m%d_%H%M%S')}.db"
    )

    backup_path = Path(tempfile.gettempdir()) / backup_name

    try:
        with sqlite3.connect(str(database_path)) as source:
            with sqlite3.connect(str(backup_path)) as destination:
                source.backup(destination)

        return FileResponse(
            path=str(backup_path),
            filename=backup_name,
            media_type="application/octet-stream",
            background=BackgroundTask(
                lambda: os.path.exists(backup_path)
                and os.remove(backup_path)
            )
        )

    except Exception as exc:
        if backup_path.exists():
            os.remove(backup_path)

        raise HTTPException(
            status_code=500,
            detail=f"Backup failed: {str(exc)}"
        )