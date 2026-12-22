
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional
from datetime import date


class ProductCreate(BaseModel):
    name: str
    category: Optional[str] = None
    price: float
    stock_quantity: int = 0
    reorder_level: Optional[int] = Field(default=None, ge=0)
    expiry_date: Optional[date] = None


class ProductResponse(ProductCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)
