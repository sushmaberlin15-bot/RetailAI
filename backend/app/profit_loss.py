
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .database import get_db
from .models import Sale, Purchase

router = APIRouter(
    prefix="/api/profit-loss",
    tags=["Profit & Loss Analysis"]
)


def calculate_sale_cost(sale, db):
    purchase = db.query(Purchase).filter(
        Purchase.product_id == sale.product_id,
        Purchase.purchase_date <= sale.sale_date
    ).order_by(
        Purchase.purchase_date.desc(),
        Purchase.id.desc()
    ).first()

    if purchase:
        return sale.quantity_sold * float(purchase.purchase_cost)

    return 0.0


@router.get("/summary")
def profit_loss_summary(db: Session = Depends(get_db)):

    sales = db.query(Sale).all()
    purchases = db.query(Purchase).all()

    total_revenue = sum(
        float(sale.total_amount or 0) for sale in sales
    )

    total_purchase_cost = sum(
        float(purchase.purchase_cost or 0) *
        purchase.quantity_added
        for purchase in purchases
    )

    cost_of_goods_sold = sum(
        calculate_sale_cost(sale, db) for sale in sales
    )

    gross_profit = total_revenue - cost_of_goods_sold

    profit_margin = (
        gross_profit / total_revenue * 100
        if total_revenue else 0
    )

    return {
        "total_revenue": round(total_revenue, 2),
        "total_purchase_cost": round(total_purchase_cost, 2),
        "cost_of_goods_sold": round(cost_of_goods_sold, 2),
        "gross_profit": round(gross_profit, 2),
        "profit_margin": round(profit_margin, 2)
    }


@router.get("/monthly")
def monthly_profit_loss(db: Session = Depends(get_db)):

    sales = db.query(Sale).order_by(Sale.sale_date.asc()).all()

    monthly = {}

    for sale in sales:
        month = sale.sale_date.strftime("%Y-%m")

        if month not in monthly:
            monthly[month] = {
                "month": month,
                "revenue": 0,
                "cost": 0
            }

        monthly[month]["revenue"] += float(
            sale.total_amount or 0
        )

        monthly[month]["cost"] += calculate_sale_cost(
            sale, db
        )

    result = []

    for item in monthly.values():
        profit = item["revenue"] - item["cost"]

        result.append({
            "month": item["month"],
            "revenue": round(item["revenue"], 2),
            "cost": round(item["cost"], 2),
            "profit": round(profit, 2)
        })

    return result
