# 🛍️ RetailAI
### AI-Powered Retail Demand Forecasting & Smart Inventory Optimization System

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.12-blue?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Machine_Learning-Random_Forest-green?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Database-SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" />
</p>

<p align="center">
  <b>Transforming Retail Operations with Artificial Intelligence 🚀</b>
</p>

---

## 🌟 About The Project

**RetailAI** is an intelligent, full-stack retail management platform developed to simplify and optimize everyday retail business operations.

It combines **Artificial Intelligence, Machine Learning, and Web Technologies** to help retailers make smarter business decisions.

From product management and sales tracking to AI-based demand forecasting and smart inventory recommendations, RetailAI brings essential retail operations together in one platform.

### 🎯 Project Vision

To build a smart retail ecosystem that minimizes inventory challenges, improves business efficiency, and enables data-driven decision-making.

---

## ✨ Key Features

| Module | Features |
|---|---|
| 📊 Dashboard | Business overview, sales statistics and inventory insights |
| 📦 Products | Product creation, editing, deletion and expiry tracking |
| 💰 Sales | Sales recording, multi-product billing and invoice generation |
| 🏬 Inventory | Stock monitoring, stock movement and low-stock alerts |
| 🤖 AI Forecasting | Future product demand prediction using Random Forest |
| 🧠 Smart Recommendations | Intelligent reorder quantity and cost estimation |
| 🛒 Purchases | Purchase tracking and purchase order management |
| 🤝 Suppliers | Supplier management and purchase tracking |
| 📈 Reports | Sales analytics, revenue and profit/loss reports |
| 🔐 User Management | Authentication, user management and activity history |
| ⚙️ Settings | Retail configuration and light/dark theme |

---

## 🤖 AI & Machine Learning

RetailAI integrates **Random Forest Regression** to predict future product demand based on historical sales information.

**Machine Learning Workflow:**

1. Collect historical sales data.
2. Process and analyze sales information.
3. Train the Random Forest Regression model.
4. Predict future product demand.
5. Generate intelligent inventory recommendations.

### 📊 Model Evaluation

- MAE – Mean Absolute Error
- RMSE – Root Mean Squared Error
- MAPE – Mean Absolute Percentage Error

---

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Recharts

### Backend
- Python
- FastAPI
- SQLAlchemy
- REST APIs

### Data Science & Machine Learning
- Pandas
- NumPy
- Scikit-learn
- Random Forest Regression

### Database & Tools
- SQLite
- Git
- GitHub
- Visual Studio Code
- Swagger UI

---

## 🏗️ System Architecture

```text
             👩‍💻 USER
                 |
                 ▼
       ┌───────────────────┐
       │   React Frontend  │
       │   Vite + CSS      │
       └───────────────────┘
                 |
                 ▼
       ┌───────────────────┐
       │   FastAPI Backend │
       │   REST APIs       │
       └───────────────────┘
                 |
        ┌────────┴────────┐
        ▼                 ▼
 ┌──────────────┐  ┌──────────────┐
 │ SQLite       │  │ Machine      │
 │ Database     │  │ Learning     │
 │              │  │ Model        │
 └──────────────┘  └──────────────┘
        |                 |
        └────────┬────────┘
                 ▼
       ┌───────────────────┐
       │ Smart Analytics & │
       │ Recommendations  │
       └───────────────────┘
                 |
                 ▼
       📊 BUSINESS INSIGHTS
```

---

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
│   └── package.json
│
├── requirements.txt
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

Follow these steps to run RetailAI locally.

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/sushmaberlin15-bot/RetailAI.git
```

### 2️⃣ Navigate to the Project

```bash
cd RetailAI
```

### 3️⃣ Create a Virtual Environment

```bash
python -m venv .venv
```

### 4️⃣ Activate the Environment

For Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### 5️⃣ Install Backend Dependencies

```bash
pip install -r requirements.txt
```

### 6️⃣ Run the Backend

```bash
uvicorn app.main:app --app-dir backend --reload
```

**Backend:** http://127.0.0.1:8000

**API Documentation:** http://127.0.0.1:8000/docs

### 7️⃣ Run the Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

**Frontend:** http://localhost:5173/

---

## 🔮 Future Enhancements

- Advanced AI forecasting algorithms.
- Real-time retail analytics.
- Cloud-based database integration.
- Advanced business intelligence.
- Mobile application integration.

---

## 👩‍💻 Developed By

### **Sushma Berlin**

🎓 B.Tech – Artificial Intelligence and Data Science

🏛️ Indra Ganesan College of Engineering

💡 Passionate about Artificial Intelligence, Data Science, and Full-Stack Development.

---

## ⭐ Support

If you find this project interesting, don't forget to **Star ⭐ this repository**!

<p align="center">
  <b>Built with ❤️, Python & Artificial Intelligence</b>
</p>

<p align="center">
  🚀 <b>RetailAI – Making Retail Smarter!</b>
</p>
