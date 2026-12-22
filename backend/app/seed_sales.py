
from datetime import date, timedelta
import random

from app.database import SessionLocal
from app.models import Product, Sale

random.seed(42)

db = SessionLocal()

try:
    product = db.query(Product).filter(Product.id == 1).first()

    if not product:
        print("Product ID 1 not found.")
    else:
        # Avoid inserting duplicate demo history
        existing_sales = db.query(Sale).filter(
            Sale.product_id == product.id
        ).all()

        if len(existing_sales) > 1:
            print("Sales history already exists. No new data added.")
        else:
            start_date = date(2026, 11, 18)

            for day in range(30):
                sale_date = start_date + timedelta(days=day)

                # Generate realistic daily sales between 3 and 10 units
                quantity = random.randint(3, 10)

                sale = Sale(
                    product_id=product.id,
                    quantity_sold=quantity,
                    sale_date=sale_date
                )

                db.add(sale)

            db.commit()

            print("30 days of demo sales history added successfully!")

            total_sales = db.query(Sale).filter(
                Sale.product_id == product.id
            ).count()

            print("Total sales records:", total_sales)

finally:
    db.close()
