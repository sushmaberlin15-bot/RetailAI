
import { useEffect, useState } from 'react'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

import './App.css'

import Login from './Login'
import UserManagement from './UserManagement'
import ActivityHistory from './ActivityHistory'

import Products from './Products'
import Sales from './Sales'
import Inventory from './Inventory'
import Forecast from './Forecast'
import Reports from './Reports'
import Purchases from './Purchases'
import Recommendations from './Recommendations'
import Suppliers from './Suppliers'
import PurchaseOrders from './PurchaseOrders'
import SupplierAnalytics from './SupplierAnalytics'
import Invoice from './Invoice'
import ProfitLoss from './ProfitLoss'
import Settings from './Settings'

const API_URL = 'http://127.0.0.1:8000'

let authFetchInstalled = false

function installAuthFetch() {
  if (authFetchInstalled) return

  const originalFetch = window.fetch.bind(window)

  window.fetch = (input, init = {}) => {
    const requestUrl =
      typeof input === 'string'
        ? input
        : input.url || String(input)

    const headers = new Headers(
      input instanceof Request ? input.headers : undefined
    )

    if (init.headers) {
      new Headers(init.headers).forEach((value, key) => {
        headers.set(key, value)
      })
    }

    const token = localStorage.getItem('retailai-token')

    if (
      token &&
      requestUrl.startsWith(`${API_URL}/api/`)
    ) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    return originalFetch(input, {
      ...init,
      headers
    })
  }

  authFetchInstalled = true
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

  const [summary, setSummary] = useState(null)
  const [forecast, setForecast] = useState(null)
  const [comparison, setComparison] = useState([])
  const [recentSales, setRecentSales] = useState([])
  const [lowStock, setLowStock] = useState([])

  // Product expiry alerts
  const [expiryAlerts, setExpiryAlerts] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [currentUser, setCurrentUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('retailai-theme') || 'light'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('retailai-theme', theme)
  }, [theme])

  function toggleTheme() {
    setTheme(current =>
      current === 'light' ? 'dark' : 'light'
    )
  }

  useEffect(() => {
    async function checkLogin() {
      const token = localStorage.getItem('retailai-token')

      if (!token) {
        setAuthLoading(false)
        return
      }

      try {
        const response = await fetch(
          `${API_URL}/api/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        if (!response.ok) {
          throw new Error('Session expired')
        }

        const user = await response.json()

        installAuthFetch()
        setCurrentUser(user)

      } catch (err) {
        localStorage.removeItem('retailai-token')
        setCurrentUser(null)

      } finally {
        setAuthLoading(false)
      }
    }

    checkLogin()
  }, [])

  function handleLogin(user) {
    installAuthFetch()
    setCurrentUser(user)
    setActivePage('Dashboard')
  }

  function handleLogout() {
    localStorage.removeItem('retailai-token')

    setCurrentUser(null)
    setActivePage('Dashboard')

    setSummary(null)
    setForecast(null)
    setComparison([])
    setRecentSales([])
    setLowStock([])
    setExpiryAlerts([])
  }

  // Dashboard data loading
  async function loadDashboard() {
    try {
      setLoading(true)
      setError('')

      const responses = await Promise.all([
        fetch(`${API_URL}/api/analytics/summary`),
        fetch(`${API_URL}/api/forecast/1?days=7`),
        fetch(`${API_URL}/api/forecast/comparison/1`),
        fetch(`${API_URL}/api/sales/`),
        fetch(`${API_URL}/api/analytics/low-stock`),
        fetch(`${API_URL}/api/products/`)
      ])

      if (responses.some(response => !response.ok)) {
        throw new Error('Unable to load dashboard data')
      }

      const [
        summaryData,
        forecastData,
        comparisonData,
        salesData,
        lowStockData,
        productsData
      ] = await Promise.all(
        responses.map(response => response.json())
      )

      setSummary(summaryData)
      setForecast(forecastData)
      setComparison(comparisonData.comparison || [])

      const productMap = {}

      productsData.forEach(product => {
        productMap[product.id] = product.name
      })

      const salesWithNames = salesData.map(sale => ({
        ...sale,
        product_name:
          productMap[sale.product_id] ||
          `Product ${sale.product_id}`
      }))

      salesWithNames.sort((a, b) => {
        return (
          new Date(b.sale_date) - new Date(a.sale_date) ||
          b.id - a.id
        )
      })

      setRecentSales(salesWithNames.slice(0, 5))
      setLowStock(lowStockData)

      // Calculate product expiry alerts
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const expiryProducts = productsData
        .filter(product => product.expiry_date)
        .map(product => {
          const expiry = new Date(
            `${product.expiry_date}T00:00:00`
          )

          const daysLeft = Math.round(
            (expiry - today) / (1000 * 60 * 60 * 24)
          )

          return {
            ...product,
            days_left: daysLeft
          }
        })
        .filter(product => product.days_left <= 30)
        .sort((a, b) => a.days_left - b.days_left)

      setExpiryAlerts(expiryProducts)

    } catch (err) {
      setError(err.message)

    } finally {
      setLoading(false)
    }
  }

  // Load dashboard only after login
  useEffect(() => {
    if (currentUser) {
      loadDashboard()
    }
  }, [currentUser])

  // Sidebar pages
  const pages = [
    'Dashboard',
    'Products',
    'Sales',
    'Inventory',
    'Purchases',
    'Purchase Orders',
    'Suppliers',
    'Supplier Analytics',
    'Recommendations',
    'AI Forecast',
    'Reports',
    'Activity History','Invoices','Profit & Loss',
    'Settings',
    'User Management'
  ]

  // Role-based page visibility
  const visiblePages = pages.filter(page => {

    if (currentUser?.role === 'Admin') {
      return true
    }

    if (currentUser?.role === 'Manager') {
      return (
        page !== 'Settings' &&
        page !== 'User Management'
      )
    }

    if (currentUser?.role === 'Staff') {
      return [
        'Dashboard',
        'Products',
        'Sales',
        'Inventory',
        'AI Forecast',
        'Reports'
      ].includes(page)
    }

    return false
  })

  if (authLoading) {
    return (
      <div className="loading">
        Checking login session...
      </div>
    )
  }

  if (!currentUser) {
    return <Login onLogin={handleLogin} />
  }

  return (
    <div className="app" data-theme={theme}>

      <aside className="sidebar">

        <h2>RetailAI</h2>

        <p className="subtitle">
          Smart Retail Management
        </p>

        <nav>
          {visiblePages.map(page => (
            <div
              key={page}
              className={
                activePage === page ? 'active' : ''
              }
              onClick={() => setActivePage(page)}
            >
              {page}
            </div>
          ))}
        </nav>

      </aside>

      <main className="main">

        <div className="theme-toolbar">

          <div className="auth-user-info">
            <strong>
              {currentUser.full_name}
            </strong>

            <span>
              {currentUser.role}
            </span>
          </div>

          <span>
            {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
          </span>

          <button
            className="theme-toggle"
            onClick={toggleTheme}
          >
            {theme === 'dark'
              ? '☀️ Light Mode'
              : '🌙 Dark Mode'}
          </button>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>

        </div>

        {activePage === 'Dashboard' ? (

          <>

            <header>

              <div>
                <h1>Dashboard Overview</h1>

                <p>
                  Welcome to RetailAI Management System
                </p>
              </div>

              <button
                className="refresh-button"
                onClick={loadDashboard}
              >
                ↻ Refresh
              </button>

            </header>

            {/* PRODUCT EXPIRY NOTIFICATION */}
            {expiryAlerts.length > 0 && (
              <div className="expiry-notification">
                <h3>⚠️ Product Expiry Notification</h3>

                <p>
                  {expiryAlerts.length} product(s) need your attention.
                </p>

                {expiryAlerts.map(product => (
                  <p key={product.id}>
                    <strong>{product.name}</strong> – {' '}
                    {product.days_left < 0
                      ? `Expired ${Math.abs(product.days_left)} days ago`
                      : product.days_left === 0
                        ? 'Expires Today'
                        : `Expires in ${product.days_left} days`}
                  </p>
                ))}
              </div>
            )}

            {loading ? (

              <div className="loading">
                Loading RetailAI Dashboard...
              </div>

            ) : error ? (

              <div className="error">
                Error: {error}. Check whether backend is running.

                <button onClick={loadDashboard}>
                  Retry
                </button>
              </div>

            ) : summary && forecast ? (

              <>

                <section className="stats">

                  <div className="stat-card">
                    <p>Total Products</p>
                    <h2>{summary.total_products}</h2>
                    <span>Products registered</span>
                  </div>

                  <div className="stat-card">
                    <p>Total Units Sold</p>
                    <h2>{summary.total_units_sold}</h2>
                    <span>Total recorded units</span>
                  </div>

                  <div className="stat-card">
                    <p>Total Revenue</p>

                    <h2>
                      ₹
                      {Number(
                        summary.total_revenue
                      ).toLocaleString('en-IN')}
                    </h2>

                    <span>Recorded sales revenue</span>
                  </div>

                  <div className="stat-card">
                    <p>Low Stock Products</p>
                    <h2>{summary.low_stock_products}</h2>
                    <span>Inventory alerts</span>
                  </div>

                </section>

                <section className="content-card">

                  <h2>AI Demand Forecasting</h2>

                  <p>
                    Product: {forecast.product_name}
                  </p>

                  <h1>
                    {forecast.total_predicted_demand} Units
                  </h1>

                  <span>
                    Predicted demand for next{' '}
                    {forecast.forecast_days} days
                  </span>

                  <p className="forecast-method">
                    Model: {forecast.method}
                  </p>

                  <p>
                    Current Stock: {forecast.current_stock} Units
                  </p>

                  <p>
                    Additional Stock Needed:{' '}
                    {forecast.additional_stock_needed} Units
                  </p>

                  <h3>Daily Forecast</h3>

                  <div className="forecast-list">

                    {forecast.forecast.map(item => (
                      <div
                        className="forecast-row"
                        key={item.date}
                      >
                        <span>{item.date}</span>

                        <strong>
                          {item.predicted_demand} Units
                        </strong>
                      </div>
                    ))}

                  </div>

                </section>

                <section className="content-card">

                  <h2>Actual vs Predicted Sales</h2>

                  {comparison.length > 0 ? (

                    <div className="chart-container">

                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >

                        <LineChart data={comparison}>

                          <CartesianGrid
                            strokeDasharray="3 3"
                          />

                          <XAxis dataKey="date" />
                          <YAxis />

                          <Tooltip />
                          <Legend />

                          <Line
                            type="monotone"
                            dataKey="actual_sales"
                            name="Actual Sales"
                            stroke="#059669"
                            strokeWidth={3}
                          />

                          <Line
                            type="monotone"
                            dataKey="predicted_sales"
                            name="Predicted Sales"
                            stroke="#f97316"
                            strokeWidth={3}
                            strokeDasharray="6 4"
                          />

                        </LineChart>

                      </ResponsiveContainer>

                    </div>

                  ) : (

                    <p>No comparison data available.</p>

                  )}

                </section>

                {/* RECENT SALES, LOW STOCK AND EXPIRY ALERTS */}
                <section className="dashboard-grid">

                  <div className="content-card">

                    <h2>Recent Sales History</h2>

                    {recentSales.length > 0 ? (

                      <div className="table-wrapper">

                        <table className="dashboard-table">

                          <thead>
                            <tr>
                              <th>Product</th>
                              <th>Quantity</th>
                              <th>Date</th>
                            </tr>
                          </thead>

                          <tbody>

                            {recentSales.map(sale => (
                              <tr key={sale.id}>
                                <td>{sale.product_name}</td>
                                <td>{sale.quantity_sold}</td>
                                <td>{sale.sale_date}</td>
                              </tr>
                            ))}

                          </tbody>

                        </table>

                      </div>

                    ) : (

                      <p>No sales records available.</p>

                    )}

                  </div>

                  <div className="content-card">

                    <h2>Low Stock Alerts</h2>

                    {lowStock.length > 0 ? (

                      <div className="alert-list">

                        {lowStock.map(product => (

                          <div
                            className="alert-item"
                            key={product.id}
                          >

                            <div>

                              <strong>{product.name}</strong>

                              <p>
                                Stock: {product.stock_quantity} Units
                              </p>

                              <small>
                                Reorder Level: {product.reorder_level}
                              </small>

                            </div>

                            <span className="stock-warning">
                              Low Stock
                            </span>

                          </div>

                        ))}

                      </div>

                    ) : (

                      <p>
                        All products have sufficient stock.
                      </p>

                    )}

                  </div>

                  {/* PRODUCT EXPIRY ALERTS */}
                  <div className="content-card">

                    <h2>Product Expiry Alerts</h2>

                    <p>
                      Products expiring within 30 days or already expired.
                    </p>

                    {expiryAlerts.length > 0 ? (

                      <div className="alert-list">

                        {expiryAlerts.map(product => (

                          <div
                            className="alert-item"
                            key={product.id}
                          >

                            <div>

                              <strong>{product.name}</strong>

                              <p>
                                Stock: {product.stock_quantity} Units
                              </p>

                              <small>
                                Expiry Date: {product.expiry_date}
                              </small>

                            </div>

                            <span
                              className={
                                product.days_left < 0
                                  ? 'expiry-expired'
                                  : 'expiry-warning'
                              }
                            >
                              {product.days_left < 0
                                ? `Expired ${Math.abs(product.days_left)} days ago`
                                : product.days_left === 0
                                  ? 'Expires Today'
                                  : `Expires in ${product.days_left} days`}
                            </span>

                          </div>

                        ))}

                      </div>

                    ) : (

                      <p>
                        No products are expiring within 30 days.
                      </p>

                    )}

                  </div>

                </section>

                <section className="content-card">

                  <h2>Model Performance</h2>

                  {forecast.evaluation ? (

                    <div className="metrics">

                      <div>
                        MAE
                        <strong>
                          {forecast.evaluation.mae}
                        </strong>
                      </div>

                      <div>
                        RMSE
                        <strong>
                          {forecast.evaluation.rmse}
                        </strong>
                      </div>

                      <div>
                        MAPE
                        <strong>
                          {forecast.evaluation.mape}%
                        </strong>
                      </div>

                    </div>

                  ) : (

                    <p>
                      Not enough historical data to evaluate the model.
                    </p>

                  )}

                </section>

              </>

            ) : null}

          </>

        ) : activePage === 'Products' ? (

          <Products />

        ) : activePage === 'Sales' ? (

          <Sales />

        ) : activePage === 'Inventory' ? (

          <Inventory />

        ) : activePage === 'Purchases' ? (

          <Purchases />

        ) : activePage === 'Purchase Orders' ? (

          <PurchaseOrders />

        ) : activePage === 'Suppliers' ? (

          <Suppliers />

        ) : activePage === 'Supplier Analytics' ? (

          <SupplierAnalytics />

        ) : activePage === 'Recommendations' ? (

          <Recommendations />

        ) : activePage === 'AI Forecast' ? (

          <Forecast />

        ) : activePage === 'Reports' ? (

          <Reports />

        ) : activePage === 'Activity History' ? (

          <ActivityHistory />
        
        ) : activePage === 'Invoices' ? (

          <Invoice />
        
        ) : activePage === 'Profit & Loss' ? (

  <ProfitLoss /> 

        ) : activePage === 'Settings' ? (

          <Settings
            theme={theme}
            onToggleTheme={toggleTheme}
          />

        ) : activePage === 'User Management' ? (

          <UserManagement />

        ) : null}

      </main>

    </div>
  )
}

export default App
