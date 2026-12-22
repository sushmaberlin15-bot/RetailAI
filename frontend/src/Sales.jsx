
import { useEffect, useMemo, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api'

const months = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'
]

function Sales() {
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])

  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [cart, setCart] = useState([])

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [selectedYear, setSelectedYear] = useState('All')
  const [selectedMonth, setSelectedMonth] = useState('All')
  const [search, setSearch] = useState('')

  async function loadData() {
    try {
      const token = localStorage.getItem('retailai-token')

      const [productRes, salesRes] = await Promise.all([
        fetch(`${API_URL}/products/`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/sales/`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      if (!productRes.ok) throw new Error('Unable to load products')
      if (!salesRes.ok) throw new Error('Unable to load sales history')

      const productData = await productRes.json()
      const salesData = await salesRes.json()

      setProducts(productData)
      setSales(Array.isArray(salesData) ? salesData : [])
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const selectedProduct = products.find(
    p => p.id === Number(productId)
  )

  const enteredQuantity = Number(quantity)

  const cartTotal = cart.reduce(
    (total, item) => total + item.unit_price * item.quantity,
    0
  )

  const totalCartUnits = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  function formatCurrency(value) {
    return `₹${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`
  }

  function formatDate(dateValue) {
    if (!dateValue) return '-'

    const parts = String(dateValue).slice(0, 10).split('-')

    if (parts.length !== 3) return dateValue

    return `${parts[2]}-${parts[1]}-${parts[0]}`
  }

  function getProductName(sale) {
    return sale.product_name ||
      products.find(p => p.id === sale.product_id)?.name ||
      `Product ${sale.product_id}`
  }

  function addToCart() {
    setMessage('')
    setError('')

    if (!selectedProduct || !quantity) {
      setError('Please select a product and enter quantity.')
      return
    }

    if (!Number.isInteger(enteredQuantity) || enteredQuantity <= 0) {
      setError('Please enter a valid whole number quantity.')
      return
    }

    const existingItem = cart.find(
      item => item.product_id === selectedProduct.id
    )

    const newQuantity =
      enteredQuantity + (existingItem?.quantity || 0)

    if (newQuantity > selectedProduct.stock_quantity) {
      setError(
        `Only ${selectedProduct.stock_quantity} units of ${selectedProduct.name} are available.`
      )
      return
    }

    if (existingItem) {
      setCart(previous =>
        previous.map(item =>
          item.product_id === selectedProduct.id
            ? { ...item, quantity: newQuantity }
            : item
        )
      )
    } else {
      setCart(previous => [
        ...previous,
        {
          product_id: selectedProduct.id,
          product_name: selectedProduct.name,
          quantity: enteredQuantity,
          unit_price: Number(selectedProduct.price)
        }
      ])
    }

    setProductId('')
    setQuantity('')
  }

  function updateCartQuantity(productId, newQuantity) {
    const product = products.find(p => p.id === productId)

    if (!product) return

    if (!Number.isInteger(newQuantity) || newQuantity < 1) {
      return
    }

    if (newQuantity > product.stock_quantity) {
      setError(
        `Only ${product.stock_quantity} units of ${product.name} are available.`
      )
      return
    }

    setError('')

    setCart(previous =>
      previous.map(item =>
        item.product_id === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    )
  }

  function removeFromCart(productId) {
    setCart(previous =>
      previous.filter(item => item.product_id !== productId)
    )
    setError('')
  }

  async function recordSale(e) {
    e.preventDefault()

    if (loading) return

    setMessage('')
    setError('')

    if (cart.length === 0) {
      setError('Please add at least one product to the cart.')
      return
    }

    for (const item of cart) {
      const product = products.find(
        p => p.id === item.product_id
      )

      if (!product || item.quantity > product.stock_quantity) {
        setError(
          `Insufficient stock for ${item.product_name}. Please refresh products.`
        )
        return
      }
    }

    setLoading(true)

    try {
      const token = localStorage.getItem('retailai-token')

      const response = await fetch(`${API_URL}/sales/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          customer_name: customerName.trim() || 'Walk-in Customer',
          items: cart.map(item => ({
            product_id: item.product_id,
            quantity_sold: item.quantity
          }))
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : JSON.stringify(data.detail || data)
        )
      }

      setMessage(
        `Sale completed successfully! Invoice: ${data.invoice_number}. Total: ${formatCurrency(data.total_amount)}`
      )

      setCart([])
      setCustomerName('')
      setProductId('')
      setQuantity('')

      await loadData()

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear()

    const availableYears = sales
      .map(sale => Number(String(sale.sale_date || '').slice(0, 4)))
      .filter(year => Number.isInteger(year) && year > 0)

    const oldestYear = Math.min(currentYear - 5, ...availableYears)
    const latestYear = Math.max(currentYear + 5, ...availableYears)

    return Array.from(
      { length: latestYear - oldestYear + 1 },
      (_, index) => String(latestYear - index)
    )
  }, [sales])

  const filteredSales = useMemo(() => {
    return sales.filter(sale => {
      const date = String(sale.sale_date || '')
      const year = date.slice(0, 4)
      const month = date.slice(5, 7)

      const productName = getProductName(sale).toLowerCase()

      const matchesYear =
        selectedYear === 'All' || year === selectedYear

      const matchesMonth =
        selectedMonth === 'All' ||
        Number(month) === Number(selectedMonth)

      const matchesSearch =
        productName.includes(search.toLowerCase()) ||
        String(sale.id).includes(search) ||
        String(sale.invoice_number || '').toLowerCase().includes(search.toLowerCase()) ||
        String(sale.customer_name || '').toLowerCase().includes(search.toLowerCase())

      return matchesYear && matchesMonth && matchesSearch
    })
  }, [sales, products, selectedYear, selectedMonth, search])

  const totalUnits = filteredSales.reduce(
    (total, sale) => total + Number(sale.quantity_sold || 0),
    0
  )

  const totalSalesAmount = filteredSales.reduce(
    (total, sale) => total + Number(sale.total_amount || 0),
    0
  )

  function downloadCSV() {
    if (filteredSales.length === 0) {
      setError('No sales records available to export.')
      return
    }

    const headers = [
      'Invoice Number',
      'Customer',
      'Product Name',
      'Product ID',
      'Quantity Sold',
      'Unit Price',
      'Total Amount',
      'Sale Date'
    ]

    const rows = filteredSales.map(sale => [
      sale.invoice_number || `SALE-${sale.id}`,
      sale.customer_name || 'Walk-in Customer',
      getProductName(sale),
      sale.product_id,
      sale.quantity_sold,
      sale.unit_price,
      sale.total_amount,
      formatDate(sale.sale_date)
    ])

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const csvContent = [
      headers,
      ...rows
    ].map(row => row.map(escapeCSV).join(',')).join('\n')

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `RetailAI_Sales_${selectedYear}_${selectedMonth}.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
    setError('')
  }

  function resetFilters() {
    setSelectedYear('All')
    setSelectedMonth('All')
    setSearch('')
    setError('')
  }

  return (
    <div className="sales-page">

      <div className="products-heading">
        <div>
          <h1>Supermarket POS Billing</h1>
          <p>Add multiple products to one customer invoice.</p>
        </div>
      </div>

      {message && <p className="product-message">{message}</p>}
      {error && <p className="sales-error">{error}</p>}

      {/* CUSTOMER DETAILS */}

      <div className="product-form">
        <h2>Customer Details</h2>

        <input
          type="text"
          placeholder="Customer Name (Optional)"
          value={customerName}
          onChange={e => setCustomerName(e.target.value)}
        />

        <p className="sales-hint">
          Leave blank for Walk-in Customer.
        </p>
      </div>

      {/* ADD PRODUCTS */}

      <div className="product-form">
        <h2>+ Add Products to Bill</h2>

        <div className="product-form-grid">

          <select
            value={productId}
            onChange={e => {
              setProductId(e.target.value)
              setError('')
            }}
          >
            <option value="">Select Product</option>

            {products.map(product => (
              <option
                key={product.id}
                value={product.id}
                disabled={product.stock_quantity <= 0}
              >
                {product.name} (Stock: {product.stock_quantity})
              </option>
            ))}
          </select>

          <input
            type="number"
            min="1"
            step="1"
            placeholder="Quantity"
            value={quantity}
            onChange={e => {
              setQuantity(e.target.value)
              setError('')
            }}
          />

        </div>

        {selectedProduct && (
          <div className="sale-preview">
            <p>Product Price: {formatCurrency(selectedProduct.price)}</p>
            <p>Available Stock: {selectedProduct.stock_quantity}</p>
            <h3>
              Item Amount: {formatCurrency(
                Number(selectedProduct.price) * enteredQuantity
              )}
            </h3>
          </div>
        )}

        <div className="product-form-actions">
          <button
            type="button"
            onClick={addToCart}
            disabled={!selectedProduct || !quantity}
          >
            + Add to Cart
          </button>
        </div>
      </div>

      {/* SHOPPING CART */}

      <div className="product-table-card sales-cart-card">

        <div className="sales-history-heading">
          <h2>Shopping Cart</h2>
          <span>{cart.length} Products</span>
        </div>

        <div className="product-table-wrapper">
          <table className="product-table">

            <thead>
              <tr>
                <th>Product</th>
                <th>Unit Price</th>
                <th>Quantity</th>
                <th>Amount</th>
                <th className="no-print">Action</th>
              </tr>
            </thead>

            <tbody>
              {cart.map(item => (
                <tr key={item.product_id}>
                  <td>{item.product_name}</td>
                  <td>{formatCurrency(item.unit_price)}</td>

                  <td>
                    <input
                      type="number"
                      min="1"
                      max={
                        products.find(
                          p => p.id === item.product_id
                        )?.stock_quantity || 1
                      }
                      value={item.quantity}
                      onChange={e =>
                        updateCartQuantity(
                          item.product_id,
                          Number(e.target.value)
                        )
                      }
                      style={{ width: '75px' }}
                    />
                  </td>

                  <td>
                    {formatCurrency(item.unit_price * item.quantity)}
                  </td>

                  <td className="no-print">
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product_id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}

              {cart.length === 0 && (
                <tr>
                  <td colSpan="5">
                    Cart is empty. Add products to create a bill.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

        <div className="sale-preview">
          <p>Total Products: {cart.length}</p>
          <p>Total Units: {totalCartUnits}</p>
          <h2>Grand Total: {formatCurrency(cartTotal)}</h2>
        </div>

        <div className="product-form-actions">
          <button
            type="button"
            onClick={() => {
              setCart([])
              setError('')
              setMessage('')
            }}
            disabled={cart.length === 0 || loading}
          >
            Clear Cart
          </button>

          <button
            type="button"
            onClick={recordSale}
            disabled={cart.length === 0 || loading}
          >
            {loading ? 'Processing Bill...' : 'Generate Invoice'}
          </button>
        </div>
      </div>

      {/* SALES SUMMARY */}

      <div className="sales-summary-grid">

        <div className="sales-summary-card">
          <span>Sales Records</span>
          <h2>{filteredSales.length}</h2>
          <p>Product sales in selected period</p>
        </div>

        <div className="sales-summary-card">
          <span>Total Units Sold</span>
          <h2>{totalUnits.toLocaleString('en-IN')}</h2>
          <p>Units in selected period</p>
        </div>

        <div className="sales-summary-card">
          <span>Total Sales Amount</span>
          <h2>{formatCurrency(totalSalesAmount)}</h2>
          <p>Sales value in selected period</p>
        </div>

      </div>

      {/* FILTERS */}

      <div className="sales-filter-card">

        <div className="sales-filter-heading">
          <div>
            <h2>Sales Reports</h2>
            <p>Choose a year, month or search sales.</p>
          </div>

          <div className="sales-report-actions">
            <button
              className="sales-print-btn"
              type="button"
              onClick={() => window.print()}
            >
              Print Report
            </button>

            <button
              className="sales-export-btn"
              type="button"
              onClick={downloadCSV}
            >
              Export CSV
            </button>
          </div>
        </div>

        <div className="sales-filter-grid">

          <div>
            <label>Year</label>
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(e.target.value)}
            >
              <option value="All">All Years</option>
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Month</label>
            <select
              value={selectedMonth}
              onChange={e => setSelectedMonth(e.target.value)}
            >
              <option value="All">All Months</option>
              {months.map((month, index) => (
                <option key={month} value={index + 1}>
                  {month}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Search</label>
            <input
              type="text"
              placeholder="Invoice, customer or product..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="sales-reset-area">
            <button
              type="button"
              className="sales-reset-btn"
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          </div>

        </div>
      </div>

      {/* SALES HISTORY */}

      <div className="product-table-card">

        <div className="sales-history-heading">
          <h2>Sales History</h2>
          <span>{filteredSales.length} Product Records Found</span>
        </div>

        <div className="product-table-wrapper">
          <table className="product-table">

            <thead>
              <tr>
                <th>Invoice Number</th>
                <th>Customer</th>
                <th>Product Name</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Amount</th>
                <th>Sale Date</th>
              </tr>
            </thead>

            <tbody>
              {filteredSales.map(sale => (
                <tr key={sale.id}>
                  <td>{sale.invoice_number || `SALE-${sale.id}`}</td>
                  <td>{sale.customer_name || 'Walk-in Customer'}</td>
                  <td>{getProductName(sale)}</td>
                  <td>{sale.quantity_sold}</td>
                  <td>{formatCurrency(sale.unit_price)}</td>
                  <td>{formatCurrency(sale.total_amount)}</td>
                  <td>{formatDate(sale.sale_date)}</td>
                </tr>
              ))}

              {filteredSales.length === 0 && (
                <tr>
                  <td colSpan="7">
                    No sales records found for this filter.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>
      </div>

    </div>
  )
}

export default Sales
