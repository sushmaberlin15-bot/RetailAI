
import { useEffect, useState } from 'react'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

import './App.css'

const API_URL = 'http://127.0.0.1:8000'

function ProfitLoss() {
  const [summary, setSummary] = useState({
    total_revenue: 0,
    total_purchase_cost: 0,
    cost_of_goods_sold: 0,
    gross_profit: 0,
    profit_margin: 0
  })

  const [monthly, setMonthly] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadProfitLoss() {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('retailai-token')

      const headers = {
        Authorization: `Bearer ${token}`
      }

      const [summaryResponse, monthlyResponse] = await Promise.all([
        fetch(`${API_URL}/api/profit-loss/summary`, { headers }),
        fetch(`${API_URL}/api/profit-loss/monthly`, { headers })
      ])

      if (!summaryResponse.ok || !monthlyResponse.ok) {
        throw new Error('Unable to load Profit & Loss data. Please login again.')
      }

      const summaryData = await summaryResponse.json()
      const monthlyData = await monthlyResponse.json()

      setSummary(summaryData)
      setMonthly(monthlyData)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfitLoss()
  }, [])

  function formatCurrency(value) {
    return `₹${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`
  }

  function exportCSV() {
    const rows = [
      ['Month', 'Revenue', 'Cost of Goods Sold', 'Profit'],
      ...monthly.map(item => [
        item.month,
        item.revenue,
        item.cost,
        item.profit
      ])
    ]

    const csv = rows.map(row =>
      row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')
    ).join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'RetailAI_Profit_Loss_Report.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  if (loading) {
    return <div className="profit-page">Loading Profit & Loss...</div>
  }

  return (
    <div className="profit-page">

      <div className="profit-heading no-print">
        <div>
          <h1>Profit & Loss Analysis</h1>
          <p>Monitor your business financial performance.</p>
        </div>

        <div className="profit-actions">
          <button onClick={loadProfitLoss}>Refresh</button>
          <button onClick={exportCSV}>Export CSV</button>
          <button onClick={() => window.print()}>Print Report</button>
        </div>
      </div>

      {error && <p className="profit-error no-print">{error}</p>}

      <div className="profit-summary">

        <div className="profit-card">
          <h3>Total Revenue</h3>
          <h2>{formatCurrency(summary.total_revenue)}</h2>
          <p>Sales income</p>
        </div>

        <div className="profit-card">
          <h3>Total Purchase Cost</h3>
          <h2>{formatCurrency(summary.total_purchase_cost)}</h2>
          <p>Total stock purchasing cost</p>
        </div>

        <div className="profit-card">
          <h3>Cost of Goods Sold</h3>
          <h2>{formatCurrency(summary.cost_of_goods_sold)}</h2>
          <p>Cost of sold products</p>
        </div>

        <div className="profit-card">
          <h3>Gross Profit</h3>
          <h2>{formatCurrency(summary.gross_profit)}</h2>
          <p>Revenue minus sold goods cost</p>
        </div>

        <div className="profit-card">
          <h3>Profit Margin</h3>
          <h2>{Number(summary.profit_margin || 0).toFixed(2)}%</h2>
          <p>Gross profit percentage</p>
        </div>

      </div>

      <div className="profit-chart-card">
        <h2>Monthly Revenue vs Cost vs Profit</h2>

        {monthly.length > 0 ? (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={value => formatCurrency(value)} />
              <Legend />
              <Bar dataKey="revenue" name="Revenue" fill="#059669" />
              <Bar dataKey="cost" name="Cost" fill="#f59e0b" />
              <Bar dataKey="profit" name="Profit" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p>No monthly sales data available.</p>
        )}
      </div>

      <div className="profit-table-card">
        <h2>Monthly Financial Report</h2>

        <div className="profit-table-wrapper">
          <table className="profit-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Revenue</th>
                <th>Cost</th>
                <th>Profit / Loss</th>
              </tr>
            </thead>

            <tbody>
              {monthly.length === 0 ? (
                <tr>
                  <td colSpan="4">No financial records found.</td>
                </tr>
              ) : (
                monthly.map((item, index) => (
                  <tr key={index}>
                    <td>{item.month}</td>
                    <td>{formatCurrency(item.revenue)}</td>
                    <td>{formatCurrency(item.cost)}</td>
                    <td className={item.profit >= 0 ? 'profit-positive' : 'profit-negative'}>
                      {formatCurrency(item.profit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}

export default ProfitLoss
