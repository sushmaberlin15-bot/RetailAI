
from datetime import date
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from .database import get_db
from .models import Sale, Product, Invoice

router = APIRouter(
    prefix="/api/sales",
    tags=["Sales"]
)


class SaleItemCreate(BaseModel):
    product_id: int
    quantity_sold: int = Field(gt=0)


class SaleCreate(BaseModel):
    customer_name: Optional[str] = "Walk-in Customer"
    items: list[SaleItemCreate] = Field(min_length=1)


@router.post("/")
def create_sale(sale: SaleCreate, db: Session = Depends(get_db)):

    try:
        # Combine duplicate product entries
        quantities = {}

        for item in sale.items:
            quantities[item.product_id] = (
                quantities.get(item.product_id, 0)
                + item.quantity_sold
            )

        # Validate products and stock
        product_details = []
        grand_total = 0

        for product_id, quantity in quantities.items():

            product = db.query(Product).filter(
                Product.id == product_id
            ).first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail=f"Product ID {product_id} not found"
                )

            if product.stock_quantity < quantity:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient stock for {product.name}. "
                        f"Available: {product.stock_quantity}"
                    )
                )

            unit_price = float(product.price)
            amount = round(unit_price * quantity, 2)

            product_details.append({
                "product": product,
                "quantity": quantity,
                "unit_price": unit_price,
                "amount": amount
            })

            grand_total += amount

        grand_total = round(grand_total, 2)

        customer_name = (
            (sale.customer_name or "").strip()
            or "Walk-in Customer"
        )

        # Create invoice header
        new_invoice = Invoice(
            invoice_number=f"TEMP-{uuid4().hex}",
            customer_name=customer_name,
            invoice_date=date.today(),
            total_amount=grand_total
        )

        db.add(new_invoice)
        db.flush()

        new_invoice.invoice_number = f"INV-{new_invoice.id:05d}"

        # Create one sale row for each product
        invoice_items = []

        for item in product_details:

            product = item["product"]

            new_sale = Sale(
                product_id=product.id,
                quantity_sold=item["quantity"],
                sale_date=date.today(),
                invoice_id=new_invoice.id,
                invoice_number=None,
                customer_name=customer_name,
                unit_price=item["unit_price"],
                total_amount=item["amount"]
            )

            db.add(new_sale)

            product.stock_quantity -= item["quantity"]

            invoice_items.append({
                "product_id": product.id,
                "product_name": product.name,
                "quantity": item["quantity"],
                "unit_price": item["unit_price"],
                "total_amount": item["amount"],
                "remaining_stock": product.stock_quantity
            })

        db.commit()
        db.refresh(new_invoice)

        return {
            "message": "Multi-product sale completed successfully",
            "invoice_id": new_invoice.id,
            "invoice_number": new_invoice.invoice_number,
            "customer_name": new_invoice.customer_name,
            "invoice_date": new_invoice.invoice_date.isoformat(),
            "items": invoice_items,
            "total_amount": new_invoice.total_amount
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to complete sale. Please try again."
        )


@router.get("/")
def get_sales(db: Session = Depends(get_db)):

    sales = db.query(Sale).order_by(
        Sale.id.desc()
    ).all()

    result = []

    for sale in sales:

        product = db.query(Product).filter(
            Product.id == sale.product_id
        ).first()

        invoice = None

        if sale.invoice_id:
            invoice = db.query(Invoice).filter(
                Invoice.id == sale.invoice_id
            ).first()

        result.append({
            "id": sale.id,
            "product_id": sale.product_id,
            "product_name": (
                product.name if product else "Unknown Product"
            ),
            "quantity_sold": sale.quantity_sold,
            "sale_date": sale.sale_date.isoformat(),
            "invoice_id": sale.invoice_id,
            "invoice_number": (
                invoice.invoice_number
                if invoice else sale.invoice_number
            ),
            "customer_name": (
                invoice.customer_name
                if invoice else sale.customer_name
            ),
            "unit_price": sale.unit_price,
            "total_amount": sale.total_amount
        })

    return result


@router.get("/invoices/")
def get_invoices(db: Session = Depends(get_db)):

    invoices = db.query(Invoice).order_by(
        Invoice.id.desc()
    ).all()

    result = []

    # New multi-product invoices
    for invoice in invoices:

        sales = db.query(Sale).filter(
            Sale.invoice_id == invoice.id
        ).all()

        items = []

        for sale in sales:

            product = db.query(Product).filter(
                Product.id == sale.product_id
            ).first()

            items.append({
                "product_id": sale.product_id,
                "product_name": (
                    product.name if product else "Unknown Product"
                ),
                "quantity_sold": sale.quantity_sold,
                "unit_price": sale.unit_price,
                "total_amount": sale.total_amount
            })

        result.append({
            "id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "customer_name": invoice.customer_name,
            "sale_date": invoice.invoice_date.isoformat(),
            "total_amount": invoice.total_amount,
            "items": items
        })

    # Preserve old single-product invoices
    old_sales = db.query(Sale).filter(
        Sale.invoice_id.is_(None),
        Sale.invoice_number.isnot(None)
    ).order_by(
        Sale.id.desc()
    ).all()

    for sale in old_sales:

        product = db.query(Product).filter(
            Product.id == sale.product_id
        ).first()

        result.append({
            "id": sale.id,
            "invoice_number": sale.invoice_number,
            "customer_name": sale.customer_name,
            "sale_date": sale.sale_date.isoformat(),
            "total_amount": sale.total_amount,
            "items": [{
                "product_id": sale.product_id,
                "product_name": (
                    product.name if product else "Unknown Product"
                ),
                "quantity_sold": sale.quantity_sold,
                "unit_price": sale.unit_price,
                "total_amount": sale.total_amount
            }]
        })

    return result