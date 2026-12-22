
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from .database import get_db
from .models import Purchase, PurchaseOrder, PurchaseOrderItem

router = APIRouter(
    prefix="/api/supplier-analytics",
    tags=["Supplier Analytics"]
)


@router.get("/")
def get_supplier_analytics(db: Session = Depends(get_db)):

    suppliers = db.query(
        PurchaseOrder.supplier_name,
        func.count(PurchaseOrder.id).label("total_orders"),
        func.sum(PurchaseOrder.total_cost).label("total_order_value")
    ).group_by(
        PurchaseOrder.supplier_name
    ).all()

    result = []

    for supplier in suppliers:

        name = supplier.supplier_name

        pending_orders = db.query(PurchaseOrder).filter(
            func.lower(PurchaseOrder.supplier_name) == name.lower(),
            PurchaseOrder.status == "Pending"
        ).count()

        completed_orders = db.query(PurchaseOrder).filter(
            func.lower(PurchaseOrder.supplier_name) == name.lower(),
            PurchaseOrder.status == "Received"
        ).count()

        partial_orders = db.query(PurchaseOrder).filter(
            func.lower(PurchaseOrder.supplier_name) == name.lower(),
            PurchaseOrder.status == "Partially Received"
        ).count()

        result.append({
            "supplier_name": name,
            "total_orders": supplier.total_orders or 0,
            "total_order_value": round(
                supplier.total_order_value or 0, 2
            ),
            "pending_orders": pending_orders,
            "completed_orders": completed_orders,
            "partial_orders": partial_orders
        })

    return {
        "total_suppliers": len(result),
        "suppliers": result
    }
