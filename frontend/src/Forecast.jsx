
import { useEffect, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

const API_URL = 'http://127.0.0.1:8000/api'

function Forecast() {
  const [products, setProducts] = useState([])
  const [productId, setProductId] = useState('')
  const [days, setDays] = useState(7)
  const [forecast, setForecast] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch(`${API_URL}/products/`)
        if (!response.ok) throw new Error('Unable to load products')

        const data = await response.json()
        setProducts(data)

        if (data.length > 0) {
          setProductId(String(data[0].id))
        }
      } catch (err) {
        setError(err.message)
      }
    }

    loadProducts()
  }, [])

  async function generateForecast(id = productId, period = days) {
    if (!id) {
      setError('Please select a product.')
      return
    }

    setLoading(true)
    setError('')
    setForecast(null)

    try {
      const response = await fetch(
        `${API_URL}/forecast/${id}?days=${period}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Forecast generation failed')
      }

      setForecast(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const totalDemand = forecast?.total_predicted_demand ?? 0
  const currentStock = forecast?.current_stock ?? 0
  const additionalStock = forecast?.additional_stock_needed ?? 0

  // Export forecast as CSV
  function exportCSV() {
    if (!forecast) return

    const rows = [
      ['RETAILAI - AI DEMAND FORECAST REPORT'],
      ['Product Name', forecast.product_name],
      ['Forecast Period', `${forecast.forecast_days} Days`],
      ['Machine Learning Model', forecast.method],
      ['Total Predicted Demand', totalDemand],
      ['Current Stock', currentStock],
      ['Additional Stock Needed', additionalStock],
      [],
      ['Date', 'Predicted Demand (Units)'],
      ...(forecast.forecast || []).map(item => [
        item.date,
        item.predicted_demand
      ]),
      [],
      ['MODEL PERFORMANCE'],
      ['MAE', forecast.evaluation?.mae ?? 'Not Available'],
      ['RMSE', forecast.evaluation?.rmse ?? 'Not Available'],
      ['MAPE', forecast.evaluation?.mape ?? 'Not Available']
    ]

    const csvContent = rows.map(row =>
      row.map(value => {
        const text = String(value ?? '').replace(/"/g, '""')
        return `"${text}"`
      }).join(',')
    ).join('\n')

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `RetailAI_Forecast_${forecast.product_name.replace(/[^a-z0-9]/gi, '_')}_${forecast.forecast_days}Days.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
  }

  // Print forecast report
  function printReport() {
    if (!forecast) return
    window.print()
  }

  return (
    <div className="forecast-page">

      <div className="products-heading">
        <div>
          <h1>AI Demand Forecasting</h1>
          <p>Predict future product demand using Machine Learning.</p>
        </div>
      </div>

      <div className="product-form forecast-controls-section">
        <h2>Generate Demand Forecast</h2>

        <div className="forecast-controls">
          <select
            value={productId}
            onChange={e => setProductId(e.target.value)}
          >
            {products.map(product => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>

          <select
            value={days}
            onChange={e => setDays(Number(e.target.value))}
          >
            <option value={7}>Next 7 Days</option>
            <option value={15}>Next 15 Days</option>
            <option value={30}>Next 30 Days</option>
          </select>

          <button
            onClick={() => generateForecast()}
            disabled={loading || !productId}
          >
            {loading ? 'Generating...' : 'Generate Forecast'}
          </button>
        </div>
      </div>

      {error && <p className="sales-error">{error}</p>}

      {loading && <p>AI model is generating predictions...</p>}

      {forecast && (
        <>

          {/* Export and Print Buttons */}

          <div className="forecast-actions print-hide">
            <button
              className="forecast-export-btn"
              onClick={exportCSV}
            >
              ↓ Export CSV
            </button>

            <button
              className="forecast-print-btn"
              onClick={printReport}
            >
              🖨 Print Report
            </button>
          </div>

          <div className="forecast-summary">

            <div className="inventory-stat">
              <h3>Predicted Demand</h3>
              <h2>{totalDemand} Units</h2>
            </div>

            <div className="inventory-stat">
              <h3>Current Stock</h3>
              <h2>{currentStock} Units</h2>
            </div>

            <div className="inventory-stat">
              <h3>Additional Stock Needed</h3>
              <h2>{additionalStock} Units</h2>
            </div>

            <div className="inventory-stat">
              <h3>Forecast Period</h3>
              <h2>{forecast.forecast_days} Days</h2>
            </div>

          </div>

          <div className="product-table-card">
            <h2>Demand Prediction Chart</h2>

            <p>Product: {forecast.product_name}</p>
            <p>Machine Learning Model: {forecast.method}</p>

            <div className="forecast-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={forecast.forecast || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />

                  <Line
                    type="monotone"
                    dataKey="predicted_demand"
                    name="Predicted Demand"
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="product-table-card">
            <h2>Daily Forecast Details</h2>

            <div className="product-table-wrapper">
              <table className="product-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Predicted Demand</th>
                  </tr>
                </thead>

                <tbody>
                  {(forecast.forecast || []).map(item => (
                    <tr key={item.date}>
                      <td>{item.date}</td>
                      <td>{item.predicted_demand} Units</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="product-table-card">
            <h2>Model Performance</h2>

            {forecast.evaluation ? (
              <div className="metrics">
                <div>
                  MAE
                  <strong>{forecast.evaluation.mae}</strong>
                </div>

                <div>
                  RMSE
                  <strong>{forecast.evaluation.rmse}</strong>
                </div>

                <div>
                  MAPE
                  <strong>{forecast.evaluation.mape}%</strong>
                </div>
              </div>
            ) : (
              <p>Not enough historical data for model evaluation.</p>
            )}
          </div>

        </>
      )}
    </div>
  )
}

export default Forecast
