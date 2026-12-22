
import math
from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from .database import get_db
from .models import Product, Sale

router = APIRouter(
    prefix="/api/recommendations",
    tags=["Smart Reorder Recommendations"]
)


@router.get("/reorder")
def get_reorder_recommendations(
    db: Session = Depends(get_db)
):
    products = db.query(Product).all()

    recommendations = []

    today = date.today()
    start_date = today - timedelta(days=30)

    for product in products:
        total_sold = db.query(
            func.coalesce(func.sum(Sale.quantity_sold), 0)
        ).filter(
            Sale.product_id == product.id,
            Sale.sale_date >= start_date,
            Sale.sale_date <= today
        ).scalar()

        average_daily_sales = float(total_sold) / 30

        lead_time_days = 7
        safety_stock = product.reorder_level or 0

        target_stock = math.ceil(
            (average_daily_sales * lead_time_days) + safety_stock
        )

        recommended_quantity = max(
            0,
            target_stock - product.stock_quantity
        )

        if recommended_quantity > 0:
            recommendations.append({
                "product_id": product.id,
                "product_name": product.name,
                "current_stock": product.stock_quantity,
                "reorder_level": product.reorder_level,
                "total_sold_last_30_days": int(total_sold),
                "average_daily_sales": round(average_daily_sales, 2),
                "recommended_quantity": recommended_quantity,
                "estimated_cost": round(
                    recommended_quantity * product.price, 2
                ),
                "priority": (
                    "High"
                    if product.stock_quantity <= product.reorder_level
                    else "Medium"
                )
            })

    return {
        "recommendation_count": len(recommendations),
        "lead_time_days": 7,
        "recommendations": recommendations
    }
