
import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error
from datetime import timedelta


def forecast_demand(sales_data, forecast_days=7):

    if not sales_data:
        return {
            "status": "insufficient_history",
            "message": "No sales history available.",
            "forecast": []
        }

    df = pd.DataFrame(sales_data)
    df["sale_date"] = pd.to_datetime(df["sale_date"])

    daily_sales = (
        df.groupby("sale_date")["quantity_sold"]
        .sum()
        .sort_index()
    )

    date_range = pd.date_range(
        start=daily_sales.index.min(),
        end=daily_sales.index.max(),
        freq="D"
    )

    daily_sales = daily_sales.reindex(date_range, fill_value=0)
    daily_sales.index.name = "sale_date"

    if len(daily_sales) < 14 or (daily_sales > 0).sum() < 5:

        average_demand = float(daily_sales.mean())

        forecast = []

        for day in range(1, forecast_days + 1):
            forecast.append({
                "date": (
                    daily_sales.index[-1] +
                    timedelta(days=day)
                ).strftime("%Y-%m-%d"),
                "predicted_demand": round(average_demand, 2)
            })

        return {
            "status": "insufficient_history",
            "method": "Average demand baseline",
            "message": "More sales history is needed.",
            "forecast": forecast,
            "evaluation": None
        }

    data = pd.DataFrame({
        "day_number": np.arange(len(daily_sales)),
        "day_of_week": daily_sales.index.dayofweek,
        "month": daily_sales.index.month,
        "quantity_sold": daily_sales.values
    })

    X = data[["day_number", "day_of_week", "month"]]
    y = data["quantity_sold"]

    # Chronological train-test split
    split_index = int(len(data) * 0.8)

    X_train = X.iloc[:split_index]
    X_test = X.iloc[split_index:]

    y_train = y.iloc[:split_index]
    y_test = y.iloc[split_index:]

    evaluation_model = RandomForestRegressor(
        n_estimators=100,
        random_state=42
    )

    evaluation_model.fit(X_train, y_train)

    test_predictions = evaluation_model.predict(X_test)

    mae = mean_absolute_error(y_test, test_predictions)

    rmse = float(
        np.sqrt(mean_squared_error(y_test, test_predictions))
    )

    non_zero_mask = y_test != 0

    if non_zero_mask.any():
        mape = float(
            np.mean(
                np.abs(
                    (y_test[non_zero_mask] -
                     test_predictions[non_zero_mask]) /
                    y_test[non_zero_mask]
                )
            ) * 100
        )
    else:
        mape = None

    evaluation = {
        "mae": round(float(mae), 2),
        "rmse": round(rmse, 2),
        "mape": round(mape, 2) if mape is not None else None,
        "test_samples": len(y_test)
    }

    # Train final model using all available history
    model = RandomForestRegressor(
        n_estimators=100,
        random_state=42
    )

    model.fit(X, y)

    forecast = []
    last_date = daily_sales.index[-1]

    for day in range(1, forecast_days + 1):

        future_date = last_date + timedelta(days=day)

        features = pd.DataFrame([{
            "day_number": len(daily_sales) + day - 1,
            "day_of_week": future_date.dayofweek,
            "month": future_date.month
        }])

        prediction = model.predict(features)[0]

        forecast.append({
            "date": future_date.strftime("%Y-%m-%d"),
            "predicted_demand": round(
                max(0, float(prediction)), 2
            )
        })

    return {
        "status": "success",
        "method": "Random Forest Regression",
        "forecast": forecast,
        "evaluation": evaluation
    }


def compare_actual_predicted(sales_data):

    if not sales_data:
        return {
            "status": "insufficient_history",
            "comparison": []
        }

    df = pd.DataFrame(sales_data)
    df["sale_date"] = pd.to_datetime(df["sale_date"])

    daily_sales = (
        df.groupby("sale_date")["quantity_sold"]
        .sum()
        .sort_index()
    )

    date_range = pd.date_range(
        start=daily_sales.index.min(),
        end=daily_sales.index.max(),
        freq="D"
    )

    daily_sales = daily_sales.reindex(
        date_range,
        fill_value=0
    )

    if len(daily_sales) < 14 or (daily_sales > 0).sum() < 5:
        return {
            "status": "insufficient_history",
            "comparison": []
        }

    data = pd.DataFrame({
        "day_number": np.arange(len(daily_sales)),
        "day_of_week": daily_sales.index.dayofweek,
        "month": daily_sales.index.month,
        "quantity_sold": daily_sales.values
    })

    X = data[["day_number", "day_of_week", "month"]]
    y = data["quantity_sold"]

    split_index = int(len(data) * 0.8)

    X_train = X.iloc[:split_index]
    X_test = X.iloc[split_index:]

    y_test = y.iloc[split_index:]

    model = RandomForestRegressor(
        n_estimators=100,
        random_state=42
    )

    model.fit(X_train, y.iloc[:split_index])

    predictions = model.predict(X_test)

    comparison = []

    for index in range(len(X_test)):
        comparison.append({
            "date": daily_sales.index[split_index + index].strftime("%Y-%m-%d"),
            "actual_sales": int(y_test.iloc[index]),
            "predicted_sales": round(
                max(0, float(predictions[index])), 2
            )
        })

    return {
        "status": "success",
        "comparison": comparison
    }
