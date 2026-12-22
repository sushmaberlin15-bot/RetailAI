
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api/products'

function getExpiryStatus(expiryDate) {
  if (!expiryDate) {
    return { label: 'Not Set', className: 'expiry-none' }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const expiry = new Date(`${expiryDate}T00:00:00`)
  const difference = Math.ceil(
    (expiry - today) / (1000 * 60 * 60 * 24)
  )

  if (difference < 0) {
    return { label: 'Expired', className: 'expiry-expired' }
  }

  if (difference === 0) {
    return { label: 'Expires Today', className: 'expiry-warning' }
  }

  if (difference <= 30) {
    return {
      label: `Expires in ${difference} days`,
      className: 'expiry-warning'
    }
  }

  return { label: 'Safe', className: 'expiry-safe' }
}

function Products() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [expiryFilter, setExpiryFilter] = useState('all')
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  const [form, setForm] = useState({
    name: '',
    category: '',
    price: '',
    stock_quantity: '',
    reorder_level: '10',
    expiry_date: ''
  })

  async function loadProducts() {
    try {
      const response = await fetch(`${API_URL}/`)
      if (!response.ok) throw new Error('Failed to load products')

      const data = await response.json()
      setProducts(data)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')

    const productData = {
      ...form,
      price: Number(form.price),
      stock_quantity: Number(form.stock_quantity),
      reorder_level: Number(form.reorder_level),
      expiry_date: form.expiry_date || null
    }

    try {
      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : `${API_URL}/`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productData)
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Unable to save product')
      }

      setMessage(
        editingId
          ? 'Product updated successfully!'
          : 'Product added successfully!'
      )

      resetForm()
      await loadProducts()
    } catch (error) {
      setMessage(error.message)
    }
  }

  function editProduct(product) {
    setEditingId(product.id)

    setForm({
      name: product.name,
      category: product.category || '',
      price: product.price,
      stock_quantity: product.stock_quantity,
      reorder_level: product.reorder_level,
      expiry_date: product.expiry_date || ''
    })
  }

  async function deleteProduct(id) {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Unable to delete product')
      }

      setMessage('Product deleted successfully!')
      await loadProducts()
    } catch (error) {
      setMessage(error.message)
    }
  }

  function resetForm() {
    setEditingId(null)

    setForm({
      name: '',
      category: '',
      price: '',
      stock_quantity: '',
      reorder_level: '10',
      expiry_date: ''
    })
  }

  // EXPIRY FILTER
  const filteredProducts = products.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      (product.category || '').toLowerCase().includes(search.toLowerCase())

    const status = getExpiryStatus(product.expiry_date)

    let matchesExpiry = true

    if (expiryFilter === 'expired') {
      matchesExpiry = status.className === 'expiry-expired'
    } else if (expiryFilter === 'expiring') {
      matchesExpiry = status.className === 'expiry-warning'
    } else if (expiryFilter === 'safe') {
      matchesExpiry = status.className === 'expiry-safe'
    } else if (expiryFilter === 'not_set') {
      matchesExpiry = status.className === 'expiry-none'
    }

    return matchesSearch && matchesExpiry
  })

  const expiredCount = products.filter(
    product => getExpiryStatus(product.expiry_date).className === 'expiry-expired'
  ).length

  const expiringCount = products.filter(
    product => getExpiryStatus(product.expiry_date).className === 'expiry-warning'
  ).length

  // CSV EXPORT
  function exportCSV() {
    if (filteredProducts.length === 0) {
      setMessage('No products available to export.')
      return
    }

    const headers = [
      'ID',
      'Product Name',
      'Category',
      'Price',
      'Stock Quantity',
      'Reorder Level',
      'Expiry Date',
      'Expiry Status'
    ]

    const rows = filteredProducts.map(product => [
      product.id,
      product.name,
      product.category || '',
      product.price,
      product.stock_quantity,
      product.reorder_level,
      product.expiry_date || 'Not Set',
      getExpiryStatus(product.expiry_date).label
    ])

    const csvContent = [
      headers,
      ...rows
    ].map(row =>
      row.map(value =>
        `"${String(value ?? '').replace(/"/g, '""')}"`
      ).join(',')
    ).join('\n')

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'RetailAI_Product_Expiry_Report.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
    setMessage('Product CSV report exported successfully!')
  }

  // PRINT REPORT
  function printReport() {
    if (filteredProducts.length === 0) {
      setMessage('No products available to print.')
      return
    }

    window.print()
  }

  if (loading) return <p>Loading products...</p>

  return (
    <div className="products-page">

      <div className="products-heading">
        <div>
          <h1>Product Management</h1>
          <p>Manage your retail products and inventory.</p>
        </div>

        <span className="product-count">
          Total Products: {products.length}
        </span>
      </div>

      {message && <p className="product-message">{message}</p>}

      {/* EXPIRY SUMMARY */}

      <div className="expiry-summary">

        <div className="expiry-summary-card">
          <h3>Total Products</h3>
          <strong>{products.length}</strong>
        </div>

        <div className="expiry-summary-card">
          <h3>Expiring Soon</h3>
          <strong className="expiry-warning-text">
            {expiringCount}
          </strong>
        </div>

        <div className="expiry-summary-card">
          <h3>Expired Products</h3>
          <strong className="expiry-danger-text">
            {expiredCount}
          </strong>
        </div>

      </div>

      {/* PRODUCT FORM */}

      <form className="product-form" onSubmit={handleSubmit}>

        <h2>{editingId ? 'Edit Product' : 'Add New Product'}</h2>

        <div className="product-form-grid">

          <input
            name="name"
            placeholder="Product Name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <input
            name="category"
            placeholder="Category"
            value={form.category}
            onChange={handleChange}
          />

          <input
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Price (₹)"
            value={form.price}
            onChange={handleChange}
            required
          />

          <input
            name="stock_quantity"
            type="number"
            min="0"
            placeholder="Stock Quantity"
            value={form.stock_quantity}
            onChange={handleChange}
            required
          />

          <input
            name="reorder_level"
            type="number"
            min="0"
            placeholder="Reorder Level"
            value={form.reorder_level}
            onChange={handleChange}
            required
          />

          <div className="expiry-input-group">
            <label htmlFor="expiry_date">Product Expiry Date</label>

            <input
              id="expiry_date"
              name="expiry_date"
              type="date"
              value={form.expiry_date}
              onChange={handleChange}
            />
          </div>

        </div>

        <div className="product-form-actions">

          <button type="submit">
            {editingId ? 'Update Product' : 'Add Product'}
          </button>

          {editingId && (
            <button
              type="button"
              className="cancel-btn"
              onClick={resetForm}
            >
              Cancel
            </button>
          )}

        </div>
      </form>

      {/* PRODUCT TABLE */}

      <div className="product-table-card">

        <div className="product-table-heading">

          <h2>All Products</h2>

          <input
            className="product-search"
            placeholder="Search product or category..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

        </div>

        {/* EXPIRY FILTER AND REPORT BUTTONS */}

        <div className="expiry-report-toolbar">

          <select
            value={expiryFilter}
            onChange={e => setExpiryFilter(e.target.value)}
            className="expiry-filter"
          >
            <option value="all">All Products</option>
            <option value="expired">Expired Products</option>
            <option value="expiring">Expiring Soon</option>
            <option value="safe">Safe Products</option>
            <option value="not_set">Expiry Not Set</option>
          </select>

          <button
            type="button"
            className="expiry-export-btn"
            onClick={exportCSV}
          >
            Export CSV
          </button>

          <button
            type="button"
            className="expiry-print-btn"
            onClick={printReport}
          >
            Print Report
          </button>

        </div>

        <p className="expiry-filter-count">
          Showing {filteredProducts.length} of {products.length} products
        </p>

        <div className="product-table-wrapper">

          <table className="product-table">

            <thead>
              <tr>
                <th>ID</th>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Reorder Level</th>
                <th>Expiry Date</th>
                <th>Expiry Status</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredProducts.map(product => {
                const status = getExpiryStatus(product.expiry_date)

                return (
                  <tr key={product.id}>

                    <td>{product.id}</td>
                    <td>{product.name}</td>
                    <td>{product.category || '-'}</td>

                    <td>
                      ₹{Number(product.price).toLocaleString('en-IN')}
                    </td>

                    <td>{product.stock_quantity}</td>
                    <td>{product.reorder_level}</td>

                    <td>
                      {product.expiry_date || 'Not Set'}
                    </td>

                    <td>
                      <span className={`expiry-badge ${status.className}`}>
                        {status.label}
                      </span>
                    </td>

                    <td className="no-print">
                      <button
                        className="edit-btn"
                        onClick={() => editProduct(product)}
                      >
                        Edit
                      </button>

                      <button
                        className="delete-btn"
                        onClick={() => deleteProduct(product.id)}
                      >
                        Delete
                      </button>
                    </td>

                  </tr>
                )
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="9">No products found.</td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      </div>

    </div>
  )
}

export default Products
