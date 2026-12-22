
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api'

function Inventory() {
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState('')

  async function loadInventory() {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_URL}/products/`, {
        method: 'GET',
        cache: 'no-store'
      })

      if (!response.ok) {
        throw new Error('Unable to load inventory')
      }

      const data = await response.json()
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      setProducts(data)
      setLastUpdated(new Date().toLocaleTimeString('en-IN'))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInventory()
  }, [])

  const totalProducts = products.length

  const totalStock = products.reduce(
    (sum, p) => sum + Number(p.stock_quantity || 0), 0
  )

  const lowStock = products.filter(
    p => p.stock_quantity <= p.reorder_level
  )

  const outOfStock = products.filter(
    p => p.stock_quantity === 0
  )

  const inventoryValue = products.reduce(
    (sum, p) => sum + Number(p.stock_quantity || 0) * Number(p.price || 0), 0
  )

  return (
    <div className="products-page">
      <div className="products-heading">
        <div>
          <h1>Inventory Management</h1>
          <p>Monitor stock levels and inventory value.</p>
          {lastUpdated && (
            <small>Last updated: {lastUpdated}</small>
          )}
        </div>

        <button
          type="button"
          onClick={loadInventory}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : '↻ Refresh Inventory'}
        </button>
      </div>

      {error && <p className="sales-error">{error}</p>}

      <div className="inventory-stats">
        <div className="inventory-stat">
          <h3>Total Products</h3>
          <h2>{totalProducts}</h2>
        </div>

        <div className="inventory-stat">
          <h3>Total Stock Units</h3>
          <h2>{totalStock}</h2>
        </div>

        <div className="inventory-stat">
          <h3>Low Stock Products</h3>
          <h2>{lowStock.length}</h2>
        </div>

        <div className="inventory-stat">
          <h3>Out of Stock</h3>
          <h2>{outOfStock.length}</h2>
        </div>
      </div>

      <div className="product-form">
        <h2>Total Inventory Value</h2>
        <h1>₹{inventoryValue.toLocaleString('en-IN')}</h1>
      </div>

      <div className="product-table-card">
        <h2>Stock Overview</h2>

        <div className="product-table-wrapper">
          <table className="product-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Available Stock</th>
                <th>Reorder Level</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {products.map(product => {
                const status =
                  product.stock_quantity === 0
                    ? 'Out of Stock'
                    : product.stock_quantity <= product.reorder_level
                    ? 'Low Stock'
                    : 'In Stock'

                return (
                  <tr key={product.id}>
                    <td>{product.name}</td>
                    <td>{product.category}</td>
                    <td>₹{product.price}</td>
                    <td>{product.stock_quantity}</td>
                    <td>{product.reorder_level}</td>
                    <td>
                      <span className={`stock-status ${status.toLowerCase().replaceAll(' ', '-')}`}>
                        {status}
                      </span>
                    </td>
                  </tr>
                )
              })}

              {products.length === 0 && !loading && (
                <tr>
                  <td colSpan="6">No products available.</td>
                </tr>
              )}

              {loading && products.length === 0 && (
                <tr>
                  <td colSpan="6">Loading inventory...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="product-table-card">
        <h2>Low Stock Alerts</h2>

        {lowStock.length === 0 ? (
          <p>All products have sufficient stock.</p>
        ) : (
          lowStock.map(product => (
            <p key={product.id}>
              ⚠️ {product.name} — Only {product.stock_quantity} units remaining.
            </p>
          ))
        )}
      </div>
    </div>
  )
}

export default Inventory
