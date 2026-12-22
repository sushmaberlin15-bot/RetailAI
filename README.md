# RetailAI – AI-Powered Retail Demand Forecasting & Smart Inventory Optimization System

## 📌 Project Overview

RetailAI is a full-stack AI-powered retail management system designed to help retailers manage products, sales, inventory, suppliers, and purchases efficiently.

It uses Machine Learning to forecast future product demand, identify low-stock products, and provide intelligent inventory recommendations.

## 🎯 Objectives

- Automate retail inventory management.
- Track daily sales and purchases.
- Forecast future product demand using Machine Learning.
- Identify low-stock products.
- Generate smart stock replenishment recommendations.
- Manage suppliers and purchase orders.
- Generate business reports and analytics.

## 🚀 Key Features

### 1. Dashboard
- Business performance overview.
- Sales and revenue statistics.
- Inventory summary.
- Low-stock alerts.

### 2. Product Management
- Add, edit, and delete products.
- Manage product categories and prices.
- Track stock quantities and reorder levels.
- Monitor product expiry dates.

### 3. Sales Management
- Record product sales.
- Multi-product billing.
- Generate invoices.
- Track sales history.

### 4. Inventory Management
- Monitor available stock.
- Track stock movements.
- Identify low-stock products.
- Manage expiry dates.

### 5. AI Demand Forecasting
- Predict future product demand.
- Random Forest Regression.
- Analyze historical sales data.
- Display forecasting performance metrics.

### 6. Smart Recommendations
- Identify products requiring replenishment.
- Recommend reorder quantities.
- Estimate replenishment costs.

### 7. Purchase Management
- Record product purchases.
- Manage purchase orders.
- Track order status and received quantities.

### 8. Supplier Management
- Add and manage suppliers.
- Track supplier-related purchases.
- Manage supplier information.

### 9. Reports & Analytics
- Analyze sales and revenue.
- Generate business reports.
- View profit and loss information.

### 10. User Management & Settings
- User authentication.
- User management.
- Activity history.
- Retail configuration settings.
- Light and dark theme support.

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Python, FastAPI |
| Database | SQLite |
| Machine Learning | Scikit-learn |
| Data Processing | Pandas, NumPy |
| Data Visualization | Recharts |
| ORM | SQLAlchemy |
| API Documentation | Swagger UI |
| Version Control | Git, GitHub |

## 🧠 Machine Learning

RetailAI uses **Random Forest Regression** for demand forecasting.

The model analyzes historical sales information to estimate future product demand.

### Evaluation Metrics

- Mean Absolute Error (MAE)
- Root Mean Squared Error (RMSE)
- Mean Absolute Percentage Error (MAPE)

## 📂 Project Structure

```text
RetailAI/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── products.py
│   │   ├── sales.py
│   │   ├── analytics.py
│   │   ├── forecasting.py
│   │   ├── purchases.py
│   │   ├── recommendations.py
│   │   └── suppliers.py
│   │
│   └── retailai.db
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── index.html
│
├── requirements.txt
├── .gitignore
└── README.md
