
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api/supplier-analytics/'

function SupplierAnalytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(API_URL)
      .then(response => {
        if (!response.ok) throw new Error('Failed to load analytics')
        return response.json()
      })
      .then(result => setData(result))
      .catch(() => setError('Unable to load supplier analytics.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="sa-message">Loading supplier analytics...</div>
  if (error) return <div className="sa-message">{error}</div>

  const totalValue = data.suppliers.reduce(
    (sum, supplier) => sum + supplier.total_order_value, 0
  )

  return (
    <div className="sa-page">
      <div className="sa-header">
        <div>
          <h1>Supplier Analytics</h1>
          <p>Monitor supplier orders and purchasing performance.</p>
        </div>
        <button onClick={() => window.location.reload()}>
          Refresh Data
        </button>
      </div>

      <div className="sa-cards">
        <div className="sa-card">
          <span>Total Suppliers</span>
          <h2>{data.total_suppliers}</h2>
        </div>
        <div className="sa-card">
          <span>Total Orders</span>
          <h2>
            {data.suppliers.reduce((sum, s) => sum + s.total_orders, 0)}
          </h2>
        </div>
        <div className="sa-card">
          <span>Total Purchase Value</span>
          <h2>₹{totalValue.toLocaleString('en-IN')}</h2>
        </div>
      </div>

      <div className="sa-table-container">
        <h2>Supplier Performance</h2>
        <div className="sa-table-scroll">
          <table className="sa-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Total Orders</th>
                <th>Purchase Value</th>
                <th>Pending</th>
                <th>Partially Received</th>
                <th>Completed</th>
              </tr>
            </thead>
            <tbody>
              {data.suppliers.map((supplier, index) => (
                <tr key={index}>
                  <td><strong>{supplier.supplier_name.trim()}</strong></td>
                  <td>{supplier.total_orders}</td>
                  <td>₹{supplier.total_order_value.toLocaleString('en-IN')}</td>
                  <td>{supplier.pending_orders}</td>
                  <td>{supplier.partial_orders}</td>
                  <td>{supplier.completed_orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.suppliers.length === 0 && (
          <p className="sa-empty">No supplier order data available yet.</p>
        )}
      </div>
    </div>
  )
}

export default SupplierAnalytics
