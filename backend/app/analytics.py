
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from .database import get_db
from .models import Product, Sale

router = APIRouter(
    prefix="/api/analytics",
    tags=["Dashboard Analytics"]
)


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db)):

    total_products = db.query(Product).count()

    total_sales = db.query(
        func.coalesce(func.sum(Sale.quantity_sold), 0)
    ).scalar()

    total_revenue = db.query(
        func.coalesce(
            func.sum(Sale.quantity_sold * Product.price), 0
        )
    ).join(
        Product, Sale.product_id == Product.id
    ).scalar()

    low_stock = db.query(Product).filter(
        Product.stock_quantity <= Product.reorder_level
    ).count()

    total_inventory_value = db.query(
        func.coalesce(
            func.sum(Product.stock_quantity * Product.price), 0
        )
    ).scalar()

    return {
        "total_products": total_products,
        "total_units_sold": total_sales,
        "total_revenue": round(float(total_revenue), 2),
        "low_stock_products": low_stock,
        "total_inventory_value": round(float(total_inventory_value), 2)
    }


@router.get("/low-stock")
def low_stock_products(db: Session = Depends(get_db)):

    products = db.query(Product).filter(
        Product.stock_quantity <= Product.reorder_level
    ).all()

    return products
