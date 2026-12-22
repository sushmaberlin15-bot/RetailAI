
import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'

const API_URL = 'http://127.0.0.1:8000/api'

const COLORS = [
  '#059669',
  '#2563eb',
  '#f97316',
  '#9333ea',
  '#0891b2',
  '#e11d48',
  '#ca8a04'
]

function Reports() {
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [error, setError] = useState('')

  async function loadReports() {
    try {
      const [productResponse, salesResponse] = await Promise.all([
        fetch(`${API_URL}/products/`),
        fetch(`${API_URL}/sales/`)
      ])

      if (!productResponse.ok || !salesResponse.ok) {
        throw new Error('Unable to load report data')
      }

      const productData = await productResponse.json()
      const salesData = await salesResponse.json()

      setProducts(productData)
      setSales(salesData)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadReports()
  }, [])


  // Export Report as CSV
  function exportCSV() {
    const headers = [
      'Product',
      'Category',
      'Units Sold',
      'Current Price',
      'Estimated Revenue'
    ]

    const rows = productSales.map(item => {
      const product = products.find(p => p.name === item.name)

      return [
        item.name,
        product?.category || 'Other',
        item.units,
        product?.price || 0,
        item.revenue
      ]
    })

    const csvContent = [
      headers.join(','),
      ...rows.map(row =>
        row.map(value =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(',')
      )
    ].join('\n')

    const blob = new Blob(
      [csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'RetailAI_Sales_Report.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  // Print Report
  function printReport() {
    window.print()
  }


  const totalUnits = sales.reduce(
    (sum, sale) => sum + Number(sale.quantity_sold || 0), 0
  )

  const totalRevenue = sales.reduce((sum, sale) => {
    const product = products.find(p => p.id === sale.product_id)
    return sum + (product
      ? Number(product.price) * Number(sale.quantity_sold)
      : 0)
  }, 0)

  // Product-wise sales
  const productSales = products.map(product => {
    const quantity = sales
      .filter(sale => sale.product_id === product.id)
      .reduce((sum, sale) => sum + Number(sale.quantity_sold || 0), 0)

    return {
      name: product.name,
      units: quantity,
      revenue: quantity * Number(product.price)
    }
  }).filter(item => item.units > 0)

  // Inventory by category
  const categoryData = Object.values(
    products.reduce((result, product) => {
      const category = product.category || 'Other'

      result[category] = result[category] || {
        name: category,
        value: 0
      }

      result[category].value += Number(product.stock_quantity || 0)
      return result
    }, {})
  ).filter(item => item.value > 0)

  // Category-wise sales
  const categorySalesData = Object.values(
    sales.reduce((result, sale) => {
      const product = products.find(p => p.id === sale.product_id)

      if (product) {
        const category = product.category || 'Other'

        result[category] = result[category] || {
          name: category,
          value: 0
        }

        result[category].value += Number(sale.quantity_sold || 0)
      }

      return result
    }, {})
  ).filter(item => item.value > 0)

  // Product-wise revenue for donut chart
  const revenueData = productSales
    .filter(item => item.revenue > 0)
    .map(item => ({
      name: item.name,
      value: item.revenue
    }))

  // Monthly sales
  const monthlySalesData = Object.values(
    sales.reduce((result, sale) => {
      if (!sale.sale_date) return result

      const date = new Date(sale.sale_date)

      if (Number.isNaN(date.getTime())) return result

      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`

      const monthName = date.toLocaleDateString('en-IN', {
        month: 'short',
        year: 'numeric'
      })

      result[monthKey] = result[monthKey] || {
        month: monthName,
        units: 0,
        revenue: 0
      }

      const product = products.find(p => p.id === sale.product_id)

      result[monthKey].units += Number(sale.quantity_sold || 0)

      if (product) {
        result[monthKey].revenue +=
          Number(product.price) * Number(sale.quantity_sold || 0)
      }

      return result
    }, {})
  ).sort((a, b) => {
    return new Date(a.month) - new Date(b.month)
  })

  const inventoryValue = products.reduce(
    (sum, product) =>
      sum + Number(product.price) * Number(product.stock_quantity || 0),
    0
  )

  return (
    <div className="reports-page">

      <div className="products-heading">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Analyze sales, revenue and inventory performance.</p>
        </div>

        
<div className="reports-actions">
  <button onClick={exportCSV} className="report-export-btn">
    Export CSV
  </button>

  <button onClick={printReport} className="report-print-btn">
    Print Report
  </button>

  <button onClick={loadReports}>
    Refresh Reports
  </button>
</div>

      </div>

      {error && <p className="sales-error">{error}</p>}

      <div className="report-stats">
        <div className="inventory-stat">
          <h3>Total Sales Records</h3>
          <h2>{sales.length}</h2>
        </div>

        <div className="inventory-stat">
          <h3>Total Units Sold</h3>
          <h2>{totalUnits}</h2>
        </div>

        <div className="inventory-stat">
          <h3>Estimated Revenue</h3>
          <h2>₹{totalRevenue.toLocaleString('en-IN')}</h2>
        </div>

        <div className="inventory-stat">
          <h3>Inventory Value</h3>
          <h2>₹{inventoryValue.toLocaleString('en-IN')}</h2>
        </div>
      </div>

      {/* Product-wise Sales */}
      <div className="product-table-card">
        <h2>Product-wise Sales Analysis</h2>

        {productSales.length > 0 ? (
          <div className="report-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productSales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />

                <Bar
                  dataKey="units"
                  name="Units Sold"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No sales data available.</p>
        )}
      </div>

      {/* Category-wise Sales Pie Chart */}
      <div className="product-table-card">
        <h2>Category-wise Sales Distribution</h2>

        {categorySalesData.length > 0 ? (
          <div className="report-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categorySalesData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={110}
                  label
                >
                  {categorySalesData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No category sales data available.</p>
        )}
      </div>

      {/* Product Revenue Donut Chart */}
      <div className="product-table-card">
        <h2>Product-wise Revenue Distribution</h2>

        {revenueData.length > 0 ? (
          <div className="report-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenueData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={110}
                  innerRadius={65}
                  paddingAngle={3}
                  label
                >
                  {revenueData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) =>
                    `₹${Number(value).toLocaleString('en-IN')}`
                  }
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No revenue data available.</p>
        )}
      </div>

      {/* Monthly Sales Chart */}
      <div className="product-table-card">
        <h2>Monthly Sales Performance</h2>

        {monthlySalesData.length > 0 ? (
          <div className="report-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySalesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />

                <Bar
                  dataKey="units"
                  name="Units Sold"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No monthly sales data available.</p>
        )}
      </div>

      {/* Inventory Category Chart */}
      <div className="product-table-card">
        <h2>Inventory by Category</h2>

        {categoryData.length > 0 ? (
          <div className="report-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={110}
                  label
                >
                  {categoryData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No inventory data available.</p>
        )}
      </div>

      {/* Product Sales Table */}
      <div className="product-table-card">
        <h2>Product Sales Report</h2>

        <div className="product-table-wrapper">
          <table className="product-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Units Sold</th>
                <th>Current Price</th>
                <th>Estimated Revenue</th>
              </tr>
            </thead>

            <tbody>
              {productSales.map((item, index) => {
                const product = products.find(p => p.name === item.name)

                return (
                  <tr key={index}>
                    <td>{item.name}</td>
                    <td>{item.units}</td>
                    <td>
                      ₹{Number(product?.price || 0).toLocaleString('en-IN')}
                    </td>
                    <td>
                      ₹{item.revenue.toLocaleString('en-IN')}
                    </td>
                  </tr>
                )
              })}

              {productSales.length === 0 && (
                <tr>
                  <td colSpan="4">No sales records available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}

export default Reports
