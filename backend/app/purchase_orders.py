
from datetime import date
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import func

from .database import get_db
from .models import (
    Product,
    Purchase,
    PurchaseOrder,
    PurchaseOrderItem
)
from .suppliers import Supplier

router = APIRouter(
    prefix="/api/purchase-orders",
    tags=["Purchase Order Management"]
)


class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)
    unit_cost: float = Field(gt=0)


class PurchaseOrderCreate(BaseModel):
    supplier_name: str = Field(min_length=2)
    expected_delivery_date: date | None = None
    items: list[OrderItemCreate] = Field(min_length=1)


class ReceiveItem(BaseModel):
    item_id: int
    quantity_received: int = Field(gt=0)


class ReceiveOrderCreate(BaseModel):
    items: list[ReceiveItem] = Field(min_length=1)


def order_details(order, db):
    items = db.query(PurchaseOrderItem).filter(
        PurchaseOrderItem.order_id == order.id
    ).all()

    item_list = []

    for item in items:
        product = db.query(Product).filter(
            Product.id == item.product_id
        ).first()

        item_list.append({
            "item_id": item.id,
            "product_id": item.product_id,
            "product_name": product.name if product else "Deleted Product",
            "quantity_ordered": item.quantity_ordered,
            "quantity_received": item.quantity_received,
            "unit_cost": item.unit_cost,
            "line_total": round(
                item.quantity_ordered * item.unit_cost, 2
            )
        })

    return {
        "id": order.id,
        "order_number": order.order_number,
        "supplier_name": order.supplier_name,
        "order_date": order.order_date,
        "expected_delivery_date": order.expected_delivery_date,
        "status": order.status,
        "total_cost": order.total_cost,
        "items": item_list
    }


@router.post("/")
def create_purchase_order(
    order_data: PurchaseOrderCreate,
    db: Session = Depends(get_db)
):
    supplier_name_clean = order_data.supplier_name.strip()

    supplier = db.query(Supplier).filter(
        func.lower(func.trim(Supplier.supplier_name))
        == supplier_name_clean.lower()
    ).first()

    if not supplier:
        raise HTTPException(
            status_code=404,
            detail=f"Supplier '{supplier_name_clean}' not found. Please check the supplier name."
        )

    # Validate all products before creating the order.
    validated_items = []
    total_cost = 0

    for item in order_data.items:
        product = db.query(Product).filter(
            Product.id == item.product_id
        ).first()

        if not product:
            raise HTTPException(
                status_code=404,
                detail=f"Product ID {item.product_id} not found."
            )

        line_total = item.quantity * item.unit_cost
        total_cost += line_total
        validated_items.append(item)

    order = PurchaseOrder(
        order_number=f"PO-{date.today().strftime('%Y%m%d')}-{uuid4().hex[:6].upper()}",
        supplier_name=supplier.supplier_name,
        order_date=date.today(),
        expected_delivery_date=order_data.expected_delivery_date,
        status="Pending",
        total_cost=round(total_cost, 2)
    )

    try:
        db.add(order)
        db.flush()

        for item in validated_items:
            db.add(
                PurchaseOrderItem(
                    order_id=order.id,
                    product_id=item.product_id,
                    quantity_ordered=item.quantity,
                    quantity_received=0,
                    unit_cost=item.unit_cost
                )
            )

        db.commit()
        db.refresh(order)

        return {
            "message": "Purchase order created successfully",
            "order": order_details(order, db)
        }

    except Exception:
        db.rollback()
        raise


@router.get("/")
def get_purchase_orders(
    db: Session = Depends(get_db)
):
    orders = db.query(PurchaseOrder).order_by(
        PurchaseOrder.id.desc()
    ).all()

    return {
        "count": len(orders),
        "orders": [
            order_details(order, db)
            for order in orders
        ]
    }


@router.get("/{order_id}")
def get_purchase_order(
    order_id: int,
    db: Session = Depends(get_db)
):
    order = db.query(PurchaseOrder).filter(
        PurchaseOrder.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Purchase order not found."
        )

    return order_details(order, db)


@router.post("/{order_id}/receive")
def receive_purchase_order(
    order_id: int,
    receive_data: ReceiveOrderCreate,
    db: Session = Depends(get_db)
):
    order = db.query(PurchaseOrder).filter(
        PurchaseOrder.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Purchase order not found."
        )

    if order.status == "Cancelled":
        raise HTTPException(
            status_code=400,
            detail="Cancelled orders cannot receive goods."
        )

    items = db.query(PurchaseOrderItem).filter(
        PurchaseOrderItem.order_id == order.id
    ).all()

    item_lookup = {item.id: item for item in items}

    # Validate all received quantities before changing stock.
    received_ids = set()

    for received in receive_data.items:
        if received.item_id in received_ids:
            raise HTTPException(
                status_code=400,
                detail="Duplicate order item in receive request."
            )

        received_ids.add(received.item_id)

        order_item = item_lookup.get(received.item_id)

        if not order_item:
            raise HTTPException(
                status_code=404,
                detail=f"Order item {received.item_id} not found."
            )

        remaining = (
            order_item.quantity_ordered -
            order_item.quantity_received
        )

        if received.quantity_received > remaining:
            raise HTTPException(
                status_code=400,
                detail=f"Only {remaining} units remain to be received for item {received.item_id}."
            )

    try:
        for received in receive_data.items:
            order_item = item_lookup[received.item_id]

            product = db.query(Product).filter(
                Product.id == order_item.product_id
            ).first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail="Product not found."
                )

            product.stock_quantity += received.quantity_received
            order_item.quantity_received += received.quantity_received

            db.add(
                Purchase(
                    product_id=product.id,
                    quantity_added=received.quantity_received,
                    purchase_cost=round(
                        received.quantity_received * order_item.unit_cost, 2
                    ),
                    supplier_name=order.supplier_name,
                    purchase_date=date.today()
                )
            )

        all_received = all(
            item.quantity_received == item.quantity_ordered
            for item in items
        )

        order.status = (
            "Received" if all_received else "Partially Received"
        )

        db.commit()
        db.refresh(order)

        return {
            "message": "Goods received and inventory updated successfully",
            "order": order_details(order, db)
        }

    except Exception:
        db.rollback()
        raise


@router.patch("/{order_id}/cancel")
def cancel_purchase_order(
    order_id: int,
    db: Session = Depends(get_db)
):
    order = db.query(PurchaseOrder).filter(
        PurchaseOrder.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Purchase order not found."
        )

    if order.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="Only pending orders can be cancelled."
        )

    order.status = "Cancelled"
    db.commit()
    db.refresh(order)

    return {
        "message": "Purchase order cancelled successfully",
        "order": order_details(order, db)
    }
