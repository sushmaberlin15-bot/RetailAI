
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import Session

from .database import Base, get_db

router = APIRouter(
    prefix="/api/suppliers",
    tags=["Supplier Management"]
)


class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    supplier_name = Column(String(100), nullable=False)
    contact_person = Column(String(100))
    phone = Column(String(20))
    email = Column(String(100))
    address = Column(String(250))


class SupplierCreate(BaseModel):
    supplier_name: str = Field(min_length=2)
    contact_person: str | None = None
    phone: str | None = None
    email: str | None = None
    address: str | None = None


@router.post("/")
def add_supplier(supplier: SupplierCreate, db: Session = Depends(get_db)):

    details = supplier.model_dump()
    details["supplier_name"] = details["supplier_name"].strip()

    if len(details["supplier_name"]) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid supplier name."
        )

    new_supplier = Supplier(**details)

    db.add(new_supplier)
    db.commit()
    db.refresh(new_supplier)

    return {
        "message": "Supplier added successfully",
        "supplier": new_supplier
    }


@router.get("/")
def get_suppliers(db: Session = Depends(get_db)):
    return db.query(Supplier).order_by(
        Supplier.id.desc()
    ).all()


@router.put("/{supplier_id}")
def update_supplier(
    supplier_id: int,
    supplier: SupplierCreate,
    db: Session = Depends(get_db)
):
    existing = db.query(Supplier).filter(
        Supplier.id == supplier_id
    ).first()

    if not existing:
        raise HTTPException(
            status_code=404,
            detail="Supplier not found"
        )

    details = supplier.model_dump()
    details["supplier_name"] = details["supplier_name"].strip()

    if len(details["supplier_name"]) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid supplier name."
        )

    for key, value in details.items():
        setattr(existing, key, value)

    db.commit()
    db.refresh(existing)

    return {
        "message": "Supplier updated successfully",
        "supplier": existing
    }


@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: int,
    db: Session = Depends(get_db)
):
    supplier = db.query(Supplier).filter(
        Supplier.id == supplier_id
    ).first()

    if not supplier:
        raise HTTPException(
            status_code=404,
            detail="Supplier not found"
        )

    db.delete(supplier)
    db.commit()

    return {"message": "Supplier deleted successfully"}
