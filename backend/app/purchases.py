
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from .database import get_db
from .models import Purchase, Product
from .suppliers import Supplier

router = APIRouter(
    prefix="/api/purchases",
    tags=["Purchases"]
)


class PurchaseCreate(BaseModel):
    product_id: int
    quantity_added: int = Field(gt=0)
    purchase_cost: float = Field(gt=0)
    supplier_name: str = Field(min_length=1)


@router.post("/")
def create_purchase(
    purchase: PurchaseCreate,
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(
        Product.id == purchase.product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    supplier_name = purchase.supplier_name.strip()

    if not supplier_name:
        raise HTTPException(
            status_code=400,
            detail="Please select a supplier."
        )

    # Case-insensitive matching and extra-space handling
    supplier = db.query(Supplier).filter(
        func.lower(func.trim(Supplier.supplier_name))
        == supplier_name.lower()
    ).first()

    if not supplier:
        raise HTTPException(
            status_code=404,
            detail="Supplier not found. Please register this supplier first."
        )

    new_purchase = Purchase(
        product_id=purchase.product_id,
        quantity_added=purchase.quantity_added,
        purchase_cost=purchase.purchase_cost,
        supplier_name=supplier.supplier_name,
        purchase_date=date.today()
    )

    product.stock_quantity += purchase.quantity_added

    db.add(new_purchase)
    db.commit()
    db.refresh(new_purchase)

    return {
        "message": "Stock restocked successfully",
        "purchase_id": new_purchase.id,
        "product_name": product.name,
        "quantity_added": purchase.quantity_added,
        "supplier_name": supplier.supplier_name,
        "remaining_stock": product.stock_quantity
    }


@router.get("/")
def get_purchases(db: Session = Depends(get_db)):
    return db.query(Purchase).order_by(
        Purchase.id.desc()
    ).all()
