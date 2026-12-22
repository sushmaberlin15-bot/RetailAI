
import { useEffect, useMemo, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api'

function Recommendations() {
  const [data, setData] = useState([])
  const [leadTime, setLeadTime] = useState(7)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [sortBy, setSortBy] = useState('priority')
  const [lastUpdated, setLastUpdated] = useState(null)

  async function loadRecommendations() {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/recommendations/reorder`)

      if (!response.ok) {
        throw new Error('Unable to load recommendations')
      }

      const result = await response.json()

      setData(result.recommendations || [])
      setLeadTime(result.lead_time_days || 7)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecommendations()
  }, [])

  // Calculate stock coverage and urgency from available API data.
  const enrichedData = useMemo(() => {
    return data.map(item => {
      const currentStock = Number(item.current_stock) || 0
      const reorderLevel = Number(item.reorder_level) || 0
      const sold = Number(item.total_sold_last_30_days) || 0
      const dailySales = sold / 30

      const coverageDays = dailySales > 0
        ? currentStock / dailySales
        : null

      let risk = 'Low'

      if (currentStock <= 0 || (coverageDays !== null && coverageDays <= leadTime)) {
        risk = 'High'
      } else if (
        currentStock <= reorderLevel ||
        (coverageDays !== null && coverageDays <= leadTime * 2)
      ) {
        risk = 'Medium'
      }

      return {
        ...item,
        currentStock,
        reorderLevel,
        sold,
        recommendedQty: Number(item.recommended_quantity) || 0,
        estimatedCost: Number(item.estimated_cost) || 0,
        coverageDays,
        risk
      }
    })
  }, [data, leadTime])

  const filteredData = useMemo(() => {
    let result = enrichedData.filter(item => {
      const matchesSearch = (item.product_name || '')
        .toLowerCase()
        .includes(search.toLowerCase())

      const matchesPriority =
        priorityFilter === 'All' ||
        item.risk === priorityFilter

      return matchesSearch && matchesPriority
    })

    result = [...result].sort((a, b) => {
      if (sortBy === 'quantity') {
        return b.recommendedQty - a.recommendedQty
      }

      if (sortBy === 'cost') {
        return b.estimatedCost - a.estimatedCost
      }

      if (sortBy === 'coverage') {
        return (a.coverageDays ?? Infinity) -
          (b.coverageDays ?? Infinity)
      }

      const rank = { High: 1, Medium: 2, Low: 3 }
      return rank[a.risk] - rank[b.risk]
    })

    return result
  }, [enrichedData, search, priorityFilter, sortBy])

  const totalUnits = enrichedData.reduce(
    (sum, item) => sum + item.recommendedQty, 0
  )

  const totalCost = enrichedData.reduce(
    (sum, item) => sum + item.estimatedCost, 0
  )

  const criticalCount = enrichedData.filter(
    item => item.risk === 'High'
  ).length

  const mediumCount = enrichedData.filter(
    item => item.risk === 'Medium'
  ).length

  function formatCurrency(value) {
    return `₹${Number(value || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })}`
  }

  function downloadCSV() {
    if (filteredData.length === 0) {
      alert('No recommendations available to export.')
      return
    }

    const headers = [
      'Product',
      'Current Stock',
      'Reorder Level',
      'Sales Last 30 Days',
      'Stock Coverage Days',
      'Recommended Quantity',
      'Estimated Cost',
      'Stock Risk'
    ]

    const rows = filteredData.map(item => [
      item.product_name,
      item.currentStock,
      item.reorderLevel,
      item.sold,
      item.coverageDays === null
        ? 'No recent sales'
        : item.coverageDays.toFixed(1),
      item.recommendedQty,
      item.estimatedCost.toFixed(2),
      item.risk
    ])

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `RetailAI_Reorder_Report_${new Date()
      .toISOString().slice(0, 10)}.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="recommendations-page">

      <div className="products-heading recommendations-heading">
        <div>
          <h1>Smart Reorder Recommendations</h1>
          <p>
            Inventory planning, stock risk monitoring and purchase suggestions.
          </p>
          {lastUpdated && (
            <small className="recommendation-updated">
              Last updated: {lastUpdated.toLocaleString('en-IN')}
            </small>
          )}
        </div>

        <div className="recommendation-actions">
          <button
            className="recommendation-secondary-btn"
            onClick={downloadCSV}
            disabled={loading || filteredData.length === 0}
          >
            Download CSV
          </button>

          <button
            className="recommendation-secondary-btn"
            onClick={() => window.print()}
          >
            Print Report
          </button>

          <button
            className="recommendation-refresh-btn"
            onClick={loadRecommendations}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="recommendation-error">
          {error}
          <button onClick={loadRecommendations}>Try Again</button>
        </div>
      )}

      <div className="report-stats recommendation-stats">
        <div className="inventory-stat">
          <h3>Products to Reorder</h3>
          <h2>{loading ? '—' : enrichedData.length}</h2>
          <p>Products requiring restocking</p>
        </div>

        <div className="inventory-stat">
          <h3>Recommended Units</h3>
          <h2>{loading ? '—' : totalUnits.toLocaleString('en-IN')}</h2>
          <p>Total quantity to purchase</p>
        </div>

        <div className="inventory-stat">
          <h3>Estimated Purchase Budget</h3>
          <h2>{loading ? '—' : formatCurrency(totalCost)}</h2>
          <p>Estimated restocking cost</p>
        </div>

        <div className="inventory-stat">
          <h3>Critical Stock Products</h3>
          <h2 className="recommendation-critical-number">
            {loading ? '—' : criticalCount}
          </h2>
          <p>High stockout risk</p>
        </div>
      </div>

      <div className="recommendation-risk-summary">
        <div>
          <span className="risk-dot risk-high"></span>
          <span>High Risk</span>
          <strong>{loading ? '—' : criticalCount}</strong>
        </div>

        <div>
          <span className="risk-dot risk-medium"></span>
          <span>Medium Risk</span>
          <strong>{loading ? '—' : mediumCount}</strong>
        </div>

        <div>
          <span className="risk-dot risk-low"></span>
          <span>Low Risk</span>
          <strong>
            {loading ? '—' : enrichedData.length - criticalCount - mediumCount}
          </strong>
        </div>
      </div>

      <div className="product-table-card recommendation-table-card">
        <div className="recommendation-table-heading">
          <div>
            <h2>Inventory Reorder Planner</h2>
            <p>
              Planning based on a {leadTime}-day supplier lead time and
              recent sales.
            </p>
          </div>
          <span className="recommendation-result-count">
            {filteredData.length} results
          </span>
        </div>

        <div className="recommendation-filters">
          <input
            type="text"
            placeholder="Search product name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Risk Levels</option>
            <option value="High">High Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="Low">Low Risk</option>
          </select>

          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
          >
            <option value="priority">Sort: Risk Priority</option>
            <option value="quantity">Sort: Recommended Quantity</option>
            <option value="cost">Sort: Estimated Cost</option>
            <option value="coverage">Sort: Lowest Stock Coverage</option>
          </select>
        </div>

        {loading ? (
          <p className="recommendation-empty">Loading recommendations...</p>
        ) : (
          <div className="product-table-wrapper">
            <table className="product-table recommendation-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Current Stock</th>
                  <th>Reorder Level</th>
                  <th>30-Day Sales</th>
                  <th>Stock Coverage</th>
                  <th>Recommended Qty</th>
                  <th>Estimated Cost</th>
                  <th>Stock Risk</th>
                </tr>
              </thead>

              <tbody>
                {filteredData.map(item => (
                  <tr key={item.product_id}>
                    <td>
                      <strong>{item.product_name}</strong>
                    </td>
                    <td>{item.currentStock}</td>
                    <td>{item.reorderLevel}</td>
                    <td>{item.sold}</td>
                    <td>
                      {item.coverageDays === null
                        ? 'No recent sales'
                        : `${item.coverageDays.toFixed(1)} days`}
                    </td>
                    <td>
                      <strong>{item.recommendedQty}</strong>
                    </td>
                    <td>{formatCurrency(item.estimatedCost)}</td>
                    <td>
                      <span className={`priority-badge ${
                        item.risk === 'High'
                          ? 'high'
                          : item.risk === 'Medium'
                            ? 'medium'
                            : 'low'
                      }`}>
                        {item.risk}
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredData.length === 0 && (
                  <tr>
                    <td colSpan="8" className="recommendation-empty">
                      {enrichedData.length === 0
                        ? 'All products have sufficient stock. No reorder required.'
                        : 'No products match your search or selected risk filter.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="recommendation-note">
        <strong>How stock risk is calculated</strong>
        <p>
          High: current stock may not cover the supplier lead time.
          Medium: stock is approaching the reorder threshold or has limited
          coverage. Low: stock coverage is currently above these thresholds.
          Coverage is estimated using sales from the last 30 days.
        </p>
      </div>

    </div>
  )
}

export default Recommendations
