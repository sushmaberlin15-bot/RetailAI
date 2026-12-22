from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .database import Base, engine, SessionLocal
from . import models
from .models import User, ActivityLog
from .auth import router as auth_router, verify_token

from .products import router as product_router
from .sales import router as sales_router
from .analytics import router as analytics_router
from .forecasting import router as forecast_router
from .purchases import router as purchase_router
from .recommendations import router as recommendation_router
from .suppliers import router as supplier_router
from .purchase_orders import router as purchase_order_router
from .supplier_analytics import router as supplier_analytics_router
from .settings import router as settings_router
from .activity_logs import router as activity_logs_router
from .profit_loss import router as profit_loss_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="RetailAI API",
    description="AI-Powered Retail Demand Forecasting and Smart Inventory Optimization System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def authentication_middleware(request: Request, call_next):

    path = request.url.path
    method = request.method

    # Allow browser CORS preflight requests
    if method == "OPTIONS":
        return await call_next(request)

    # Public API endpoints (no login required)
    public_paths = [
        "/api/auth/status",
        "/api/auth/setup-admin",
        "/api/auth/login",
        "/api/health"
    ]

    # Allow public endpoints
    if not path.startswith("/api/") or path in public_paths:
        return await call_next(request)

    # Check Authorization header
    authorization = request.headers.get("Authorization", "")

    if not authorization.startswith("Bearer "):
        return JSONResponse(
            status_code=401,
            content={"detail": "Please login to continue"}
        )

    token = authorization.replace("Bearer ", "", 1)

    # Verify login token
    user_id = verify_token(token)

    if not user_id:
        return JSONResponse(
            status_code=401,
            content={"detail": "Invalid or expired login session"}
        )

    db = SessionLocal()

    try:
        # Find logged-in user
        user = db.query(User).filter(User.id == user_id).first()

        if not user or not user.is_active:
            return JSONResponse(
                status_code=401,
                content={"detail": "User account is inactive"}
            )

        role = user.role

        # Staff permissions
        if role == "Staff":

            allowed = (
                (path.startswith("/api/products") and method == "GET")
                or
                (path.startswith("/api/sales") and method in ["GET", "POST"])
                or
                (path.startswith("/api/analytics") and method == "GET")
                or
                (path.startswith("/api/forecast") and method == "GET")
            )

            if not allowed:
                return JSONResponse(
                    status_code=403,
                    content={"detail": "You do not have permission"}
                )

        # Manager permissions
        elif role == "Manager":

            if (
                path.startswith("/api/auth/users")
                or path.startswith("/api/settings")
            ):
                return JSONResponse(
                    status_code=403,
                    content={"detail": "Admin permission required"}
                )

        # Admin has full access

        elif role != "Admin":
            return JSONResponse(
                status_code=403,
                content={"detail": "Invalid user role"}
            )

                # Store authenticated user in request
        request.state.user = user

        # Process the API request
        response = await call_next(request)

        # Automatically record successful data changes
        if (
            method in ["POST", "PUT", "PATCH", "DELETE"]
            and response.status_code < 400
            and not path.startswith("/api/activity-logs")
        ):
            module = path.strip("/").split("/")[1]

            action_map = {
                "POST": "CREATE",
                "PUT": "UPDATE",
                "PATCH": "UPDATE",
                "DELETE": "DELETE"
            }

            activity = ActivityLog(
                user_id=user.id,
                username=user.username,
                user_role=user.role,
                action=action_map[method],
                module=module,
                description=f"{user.username} performed {action_map[method]} in {module}"
            )

            db.add(activity)
            db.commit()

        return response

    finally:
        db.close()

app.include_router(product_router)
app.include_router(sales_router)
app.include_router(analytics_router)
app.include_router(forecast_router)
app.include_router(purchase_router)
app.include_router(recommendation_router)
app.include_router(supplier_router)
app.include_router(purchase_order_router)
app.include_router(supplier_analytics_router)
app.include_router(settings_router)
app.include_router(auth_router)
app.include_router(activity_logs_router)
app.include_router(profit_loss_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to RetailAI Backend!",
        "status": "Running Successfully"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "Healthy",
        "project": "RetailAI"
    }