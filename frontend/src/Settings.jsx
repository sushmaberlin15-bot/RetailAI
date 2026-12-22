
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api'

const defaultSettings = {
  store_name: 'My Retail Store',
  owner_name: '',
  email: '',
  phone: '',
  address: '',
  low_stock_alert: true,
  out_of_stock_alert: true,
  purchase_order_alert: true,
  forecast_alert: true,
  currency: 'INR',
  date_format: 'YYYY-MM-DD',
  time_format: '24-hour',
  default_reorder_level: 10,
  supplier_lead_time: 7,
  stock_warning_percentage: 20
}

function Settings({ theme, onToggleTheme }) {
  const [products, setProducts] = useState([])
  const [productId, setProductId] = useState('')
  const [reorderLevel, setReorderLevel] = useState('')
  const [settings, setSettings] = useState(defaultSettings)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [health, setHealth] = useState(null)
  const [healthLoading, setHealthLoading] = useState(false)

  useEffect(() => {
    loadSettings()
    loadProducts()
    checkHealth()
  }, [])

  async function loadSettings() {
    try {
      const response = await fetch(`${API_URL}/settings/`)
      if (!response.ok) throw new Error('Unable to load settings')

      const data = await response.json()

      setSettings({
        ...defaultSettings,
        ...data,
        low_stock_alert: Boolean(data.low_stock_alert),
        out_of_stock_alert: Boolean(data.out_of_stock_alert),
        purchase_order_alert: Boolean(data.purchase_order_alert),
        forecast_alert: Boolean(data.forecast_alert)
      })
    } catch (err) {
      setError(err.message)
    }
  }

  async function loadProducts() {
    try {
      const response = await fetch(`${API_URL}/products/`)
      if (!response.ok) throw new Error('Unable to load products')

      const data = await response.json()
      setProducts(data)

      if (data.length > 0) {
        setProductId(String(data[0].id))
        setReorderLevel(String(data[0].reorder_level))
      }
    } catch (err) {
      setError(err.message)
    }
  }

  async function checkHealth() {
    setHealthLoading(true)

    try {
      const response = await fetch(`${API_URL}/settings/health`)
      if (!response.ok) throw new Error('Health check failed')

      setHealth(await response.json())
    } catch {
      setHealth(null)
    } finally {
      setHealthLoading(false)
    }
  }

  const selectedProduct = products.find(
    product => product.id === Number(productId)
  )

  function updateField(field, value) {
    setSettings(previous => ({
      ...previous,
      [field]: value
    }))
  }

  function handleProductChange(value) {
    setProductId(value)

    const product = products.find(
      item => item.id === Number(value)
    )

    setReorderLevel(
      product ? String(product.reorder_level) : ''
    )

    setMessage('')
    setError('')
  }

  async function saveAllSettings(e) {
    e.preventDefault()
    setMessage('')
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/settings/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Unable to save settings'
        )
      }

      setSettings({
        ...defaultSettings,
        ...data,
        low_stock_alert: Boolean(data.low_stock_alert),
        out_of_stock_alert: Boolean(data.out_of_stock_alert),
        purchase_order_alert: Boolean(data.purchase_order_alert),
        forecast_alert: Boolean(data.forecast_alert)
      })

      setMessage('All application settings saved successfully!')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveProductReorder(e) {
    e.preventDefault()
    setMessage('')
    setError('')

    if (
      !selectedProduct ||
      reorderLevel === '' ||
      Number(reorderLevel) < 0
    ) {
      setError('Select a product and enter a valid reorder level.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        `${API_URL}/products/${selectedProduct.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: selectedProduct.name,
            category: selectedProduct.category,
            price: selectedProduct.price,
            stock_quantity: selectedProduct.stock_quantity,
            reorder_level: Number(reorderLevel)
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Unable to update reorder level'
        )
      }

      setMessage('Product reorder level updated successfully!')
      await loadProducts()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function exportBusinessData() {
    setError('')
    setMessage('')

    try {
      const [productResponse, salesResponse, purchaseResponse] =
        await Promise.all([
          fetch(`${API_URL}/products/`),
          fetch(`${API_URL}/sales/`),
          fetch(`${API_URL}/purchases/`)
        ])

      if (
        !productResponse.ok ||
        !salesResponse.ok ||
        !purchaseResponse.ok
      ) {
        throw new Error('Unable to retrieve business data')
      }

      const [productData, salesData, purchaseData] =
        await Promise.all([
          productResponse.json(),
          salesResponse.json(),
          purchaseResponse.json()
        ])

      const rows = [
        ['Record Type', 'ID', 'Product', 'Category', 'Quantity', 'Amount', 'Supplier', 'Date']
      ]

      productData.forEach(item => {
        rows.push([
          'Product',
          item.id,
          item.name,
          item.category || '',
          item.stock_quantity,
          item.price,
          '',
          ''
        ])
      })

      salesData.forEach(item => {
        const product = productData.find(
          p => p.id === item.product_id
        )

        rows.push([
          'Sale',
          item.id,
          product?.name || `Product ${item.product_id}`,
          product?.category || '',
          item.quantity_sold,
          product ? Number(product.price) * Number(item.quantity_sold) : '',
          '',
          item.sale_date
        ])
      })

      purchaseData.forEach(item => {
        const product = productData.find(
          p => p.id === item.product_id
        )

        rows.push([
          'Purchase',
          item.id,
          product?.name || `Product ${item.product_id}`,
          product?.category || '',
          item.quantity_added,
          item.purchase_cost,
          item.supplier_name || '',
          item.purchase_date
        ])
      })

      const csv = rows
        .map(row =>
          row.map(value =>
            `"${String(value ?? '').replace(/"/g, '""')}"`
          ).join(',')
        )
        .join('\n')

      const blob = new Blob(
        ['\uFEFF' + csv],
        { type: 'text/csv;charset=utf-8;' }
      )

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = 'RetailAI_Business_Data.csv'
      link.click()

      URL.revokeObjectURL(url)

      setMessage('Business data exported successfully!')
    } catch (err) {
      setError(err.message)
    }
  }

  async function downloadBackup() {
    setError('')
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/settings/backup`)

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Backup download failed')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = 'RetailAI_Database_Backup.db'
      link.click()

      URL.revokeObjectURL(url)

      setMessage('Database backup downloaded successfully!')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="settings-page">

      <div className="settings-header">
        <div>
          <h1>System Settings</h1>
          <p>Manage your RetailAI application and store preferences.</p>
        </div>
        <span className="settings-version">RetailAI v1.0</span>
      </div>

      {message && (
        <div className="settings-success">{message}</div>
      )}

      {error && (
        <div className="settings-error">{error}</div>
      )}

      <form onSubmit={saveAllSettings}>

        {/* STORE PROFILE */}

        <section className="settings-section">
          <div className="settings-section-heading">
            <div>
              <h2>Store Profile</h2>
              <p>Manage your retail business information.</p>
            </div>
            <span>🏪</span>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Store Name</label>
              <input
                value={settings.store_name}
                onChange={e => updateField('store_name', e.target.value)}
                required
              />
            </div>

            <div className="settings-field">
              <label>Owner Name</label>
              <input
                value={settings.owner_name}
                onChange={e => updateField('owner_name', e.target.value)}
              />
            </div>

            <div className="settings-field">
              <label>Email Address</label>
              <input
                type="email"
                value={settings.email}
                onChange={e => updateField('email', e.target.value)}
              />
            </div>

            <div className="settings-field">
              <label>Phone Number</label>
              <input
                type="tel"
                value={settings.phone}
                onChange={e => updateField('phone', e.target.value)}
              />
            </div>

            <div className="settings-field settings-full">
              <label>Store Address</label>
              <textarea
                rows="3"
                value={settings.address}
                onChange={e => updateField('address', e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* APPEARANCE */}

        <section className="settings-section">
          <div className="settings-section-heading">
            <div>
              <h2>Appearance</h2>
              <p>Choose how RetailAI looks on your device.</p>
            </div>
            <span>🎨</span>
          </div>

          <div className="settings-preference-row">
            <div>
              <strong>Application Theme</strong>
              <p>Switch between light and dark appearance.</p>
            </div>

            <button
              type="button"
              className="settings-action-btn"
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
            </button>
          </div>

          <div className="settings-theme-preview">
            <div className={`theme-preview-box ${theme === 'light' ? 'selected' : ''}`}>
              <div className="theme-preview-light">
                <span />
                <span />
                <span />
              </div>
              <strong>Light</strong>
            </div>

            <div className={`theme-preview-box ${theme === 'dark' ? 'selected' : ''}`}>
              <div className="theme-preview-dark">
                <span />
                <span />
                <span />
              </div>
              <strong>Dark</strong>
            </div>
          </div>
        </section>

        {/* NOTIFICATIONS */}

        <section className="settings-section">
          <div className="settings-section-heading">
            <div>
              <h2>Notification Preferences</h2>
              <p>Configure which alerts should be enabled.</p>
            </div>
            <span>🔔</span>
          </div>

          {[
            ['low_stock_alert', 'Low Stock Alerts', 'Alert when products reach reorder level.'],
            ['out_of_stock_alert', 'Out of Stock Alerts', 'Alert when products have zero stock.'],
            ['purchase_order_alert', 'Purchase Order Alerts', 'Enable purchase order status preferences.'],
            ['forecast_alert', 'Forecast Alerts', 'Enable demand forecast alert preferences.']
          ].map(([key, title, description]) => (
            <div className="settings-preference-row" key={key}>
              <div>
                <strong>{title}</strong>
                <p>{description}</p>
              </div>

              <label className="settings-switch">
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={e => updateField(key, e.target.checked)}
                />
                <span />
              </label>
            </div>
          ))}

          <p className="settings-note">
            These settings store your alert preferences. Automatic email or SMS
            delivery requires a separate notification service.
          </p>
        </section>

        {/* REGIONAL SETTINGS */}

        <section className="settings-section">
          <div className="settings-section-heading">
            <div>
              <h2>Regional Settings</h2>
              <p>Configure currency and date display preferences.</p>
            </div>
            <span>🌍</span>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Currency</label>
              <select
                value={settings.currency}
                onChange={e => updateField('currency', e.target.value)}
              >
                <option value="INR">Indian Rupee (₹)</option>
                <option value="USD">US Dollar ($)</option>
                <option value="EUR">Euro (€)</option>
                <option value="GBP">British Pound (£)</option>
              </select>
            </div>

            <div className="settings-field">
              <label>Date Format</label>
              <select
                value={settings.date_format}
                onChange={e => updateField('date_format', e.target.value)}
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="DD-MM-YYYY">DD-MM-YYYY</option>
                <option value="MM-DD-YYYY">MM-DD-YYYY</option>
              </select>
            </div>

            <div className="settings-field">
              <label>Time Format</label>
              <select
                value={settings.time_format}
                onChange={e => updateField('time_format', e.target.value)}
              >
                <option value="24-hour">24-hour</option>
                <option value="12-hour">12-hour</option>
              </select>
            </div>
          </div>

          <p className="settings-note">
            These preferences are saved here. Other pages will need to use
            them to change their displayed currency and date formats.
          </p>
        </section>

        {/* INVENTORY CONFIGURATION */}

        <section className="settings-section">
          <div className="settings-section-heading">
            <div>
              <h2>Inventory Configuration</h2>
              <p>Set default stock management preferences.</p>
            </div>
            <span>📦</span>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Default Reorder Level</label>
              <input
                type="number"
                min="0"
                value={settings.default_reorder_level}
                onChange={e => updateField(
                  'default_reorder_level',
                  Number(e.target.value)
                )}
              />
            </div>

            <div className="settings-field">
              <label>Supplier Lead Time (Days)</label>
              <input
                type="number"
                min="1"
                value={settings.supplier_lead_time}
                onChange={e => updateField(
                  'supplier_lead_time',
                  Number(e.target.value)
                )}
              />
            </div>

            <div className="settings-field">
              <label>Stock Warning Percentage</label>
              <input
                type="number"
                min="1"
                max="100"
                value={settings.stock_warning_percentage}
                onChange={e => updateField(
                  'stock_warning_percentage',
                  Number(e.target.value)
                )}
              />
            </div>
          </div>

          <div className="settings-info-banner">
            Default reorder level will be used when creating new products
            without specifying their own reorder level.
          </div>
        </section>

        <div className="settings-save-area">
          <button
            type="submit"
            className="settings-save-btn"
            disabled={loading}
          >
            {loading ? 'Saving...' : '💾 Save All Settings'}
          </button>
        </div>

      </form>

      {/* INDIVIDUAL PRODUCT REORDER */}

      <section className="settings-section">
        <div className="settings-section-heading">
          <div>
            <h2>Product Reorder Configuration</h2>
            <p>Set a separate reorder level for an existing product.</p>
          </div>
          <span>📋</span>
        </div>

        <form onSubmit={saveProductReorder}>
          <div className="settings-grid">
            <div className="settings-field">
              <label>Select Product</label>
              <select
                value={productId}
                onChange={e => handleProductChange(e.target.value)}
                required
              >
                {products.map(product => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="settings-field">
              <label>Minimum Reorder Level</label>
              <input
                type="number"
                min="0"
                value={reorderLevel}
                onChange={e => setReorderLevel(e.target.value)}
                required
              />
            </div>
          </div>

          {selectedProduct && (
            <div className="settings-info-banner">
              <strong>{selectedProduct.name}</strong>
              <p>Current Stock: {selectedProduct.stock_quantity} Units</p>
              <p>Current Reorder Level: {selectedProduct.reorder_level} Units</p>
            </div>
          )}

          <button
            type="submit"
            className="settings-action-btn"
            disabled={loading || !selectedProduct}
          >
            Update Product Reorder Level
          </button>
        </form>
      </section>

      {/* DATA MANAGEMENT */}

      <section className="settings-section">
        <div className="settings-section-heading">
          <div>
            <h2>Data Management</h2>
            <p>Export business records and download a database backup.</p>
          </div>
          <span>💾</span>
        </div>

        <div className="settings-data-grid">
          <div className="settings-data-card">
            <h3>Export Business Data</h3>
            <p>
              Download products, sales and purchase records as a CSV file.
            </p>
            <button
              type="button"
              className="settings-action-btn"
              onClick={exportBusinessData}
            >
              ↓ Export CSV
            </button>
          </div>

          <div className="settings-data-card">
            <h3>Database Backup</h3>
            <p>
              Download a copy of your RetailAI SQLite database.
            </p>
            <button
              type="button"
              className="settings-action-btn"
              onClick={downloadBackup}
            >
              ↓ Download Backup
            </button>
          </div>
        </div>
      </section>

      {/* SYSTEM INFORMATION */}

      <section className="settings-section">
        <div className="settings-section-heading">
          <div>
            <h2>System Information</h2>
            <p>Application details and backend connectivity.</p>
          </div>
          <span>🖥️</span>
        </div>

        <div className="settings-system-grid">
          <div>
            <span>Application</span>
            <strong>RetailAI</strong>
          </div>
          <div>
            <span>Platform</span>
            <strong>Web-based Retail Management</strong>
          </div>
          <div>
            <span>Frontend</span>
            <strong>React.js</strong>
          </div>
          <div>
            <span>Backend</span>
            <strong>FastAPI</strong>
          </div>
          <div>
            <span>Database</span>
            <strong>SQLite</strong>
          </div>
          <div>
            <span>Forecasting Model</span>
            <strong>Random Forest</strong>
          </div>
          <div>
            <span>Backend Status</span>
            <strong className={health ? 'status-online' : 'status-offline'}>
              {healthLoading
                ? 'Checking...'
                : health
                  ? health.backend
                  : 'Unavailable'}
            </strong>
          </div>
          <div>
            <span>Database Status</span>
            <strong className={health ? 'status-online' : 'status-offline'}>
              {health ? health.database : 'Not checked'}
            </strong>
          </div>
        </div>

        <button
          type="button"
          className="settings-action-btn"
          onClick={checkHealth}
          disabled={healthLoading}
        >
          {healthLoading ? 'Checking...' : '↻ Check System Status'}
        </button>
      </section>

    </div>
  )
}

export default Settings
