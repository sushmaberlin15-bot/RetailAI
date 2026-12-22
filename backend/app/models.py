
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Date,
    DateTime,
    ForeignKey
)
from datetime import datetime
from .database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(100))
    price = Column(Float, nullable=False)
    stock_quantity = Column(Integer, default=0)
    reorder_level = Column(Integer, default=10)
    expiry_date = Column(Date, nullable=True)


# NEW: Invoice Header
class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(
        String(30), unique=True, nullable=False, index=True
    )
    customer_name = Column(
        String(100), nullable=False, default="Walk-in Customer"
    )
    invoice_date = Column(Date, nullable=False)
    total_amount = Column(Float, nullable=False, default=0)


class Sale(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)

    # Each row represents one product sold
    product_id = Column(Integer, ForeignKey("products.id"))
    quantity_sold = Column(Integer, nullable=False)
    sale_date = Column(Date, nullable=False)

    # Link multiple sale rows to one invoice
    invoice_id = Column(
        Integer,
        ForeignKey("invoices.id"),
        nullable=True,
        index=True
    )

    # Legacy invoice fields retained for compatibility
    invoice_number = Column(String(30), unique=True, nullable=True)
    customer_name = Column(
        String(100),
        nullable=False,
        default="Walk-in Customer"
    )
    unit_price = Column(Float, nullable=False, default=0)
    total_amount = Column(Float, nullable=False, default=0)


class Purchase(Base):
    __tablename__ = "purchases"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity_added = Column(Integer, nullable=False)
    purchase_cost = Column(Float, nullable=False)
    supplier_name = Column(String(100), nullable=True)
    purchase_date = Column(Date, nullable=False)


class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(50), unique=True, nullable=False, index=True)
    supplier_name = Column(String(100), nullable=False)
    order_date = Column(Date, nullable=False)
    expected_delivery_date = Column(Date, nullable=True)
    status = Column(String(30), default="Pending", nullable=False)
    total_cost = Column(Float, default=0)


class PurchaseOrderItem(Base):
    __tablename__ = "purchase_order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(
        Integer,
        ForeignKey("purchase_orders.id"),
        nullable=False
    )
    product_id = Column(
        Integer,
        ForeignKey("products.id"),
        nullable=False
    )
    quantity_ordered = Column(Integer, nullable=False)
    quantity_received = Column(Integer, default=0, nullable=False)
    unit_cost = Column(Float, nullable=False)


class RetailSettings(Base):
    __tablename__ = "retail_settings"

    id = Column(Integer, primary_key=True, index=True, default=1)

    store_name = Column(String(150), default="My Retail Store")
    owner_name = Column(String(100), default="")
    email = Column(String(150), default="")
    phone = Column(String(30), default="")
    address = Column(String(300), default="")

    low_stock_alert = Column(Integer, default=1)
    out_of_stock_alert = Column(Integer, default=1)
    purchase_order_alert = Column(Integer, default=1)
    forecast_alert = Column(Integer, default=1)

    currency = Column(String(10), default="INR")
    date_format = Column(String(30), default="YYYY-MM-DD")
    time_format = Column(String(10), default="24-hour")

    default_reorder_level = Column(Integer, default=10)
    supplier_lead_time = Column(Integer, default=7)
    stock_warning_percentage = Column(Integer, default=20)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    username = Column(String(50), unique=True, nullable=False, index=True)
    password_hash = Column(String(300), nullable=False)
    role = Column(String(20), default="Staff", nullable=False)
    is_active = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    username = Column(String(50), nullable=False)
    user_role = Column(String(20), nullable=False)
    action = Column(String(50), nullable=False)
    module = Column(String(50), nullable=False)
    description = Column(String(500), nullable=False)
    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
