
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .database import get_db
from .models import Product, Sale
from .ml.forecast import forecast_demand, compare_actual_predicted

router = APIRouter(
    prefix="/api/forecast",
    tags=["AI Demand Forecasting"]
)


@router.get("/{product_id}")
def get_product_forecast(
    product_id: int,
    days: int = Query(default=7, ge=1, le=30),
    db: Session = Depends(get_db)
):

    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    sales = db.query(Sale).filter(
        Sale.product_id == product_id
    ).order_by(Sale.sale_date).all()

    sales_data = [
        {
            "sale_date": sale.sale_date,
            "quantity_sold": sale.quantity_sold
        }
        for sale in sales
    ]

    result = forecast_demand(
        sales_data,
        forecast_days=days
    )

    total_predicted_demand = round(
        sum(
            item["predicted_demand"]
            for item in result["forecast"]
        ),
        2
    )

    recommended_stock = max(
        0,
        int(round(total_predicted_demand)) -
        product.stock_quantity
    )

    return {
        "product_id": product.id,
        "product_name": product.name,
        "current_stock": product.stock_quantity,
        "forecast_days": days,
        "forecast_status": result["status"],
        "method": result.get("method"),
        "message": result.get("message"),
        "forecast": result["forecast"],
        "total_predicted_demand": total_predicted_demand,
        "additional_stock_needed": recommended_stock,
        "evaluation": result.get("evaluation")
    }

@router.get("/comparison/{product_id}")
def get_forecast_comparison(
    product_id: int,
    db: Session = Depends(get_db)
):

    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    sales = db.query(Sale).filter(
        Sale.product_id == product_id
    ).order_by(Sale.sale_date).all()

    sales_data = [
        {
            "sale_date": sale.sale_date,
            "quantity_sold": sale.quantity_sold
        }
        for sale in sales
    ]

    result = compare_actual_predicted(sales_data)

    return {
        "product_id": product.id,
        "product_name": product.name,
        "comparison_status": result["status"],
        "comparison": result["comparison"]
    }
