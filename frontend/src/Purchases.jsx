
import { useEffect, useMemo, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api'

function Purchases() {
  const [products, setProducts] = useState([])
  const [purchases, setPurchases] = useState([])
  const [sales, setSales] = useState([])
  const [suppliers, setSuppliers] = useState([])

  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [cost, setCost] = useState('')
  const [supplier, setSupplier] = useState('')

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  async function loadData() {
    try {
      setRefreshing(true)
      setError('')

      const [
        productResponse,
        purchaseResponse,
        salesResponse,
        supplierResponse
      ] = await Promise.all([
        fetch(`${API_URL}/products/`, { cache: 'no-store' }),
        fetch(`${API_URL}/purchases/`, { cache: 'no-store' }),
        fetch(`${API_URL}/sales/`, { cache: 'no-store' }),
        fetch(`${API_URL}/suppliers/`, { cache: 'no-store' })
      ])

      if (
        !productResponse.ok ||
        !purchaseResponse.ok ||
        !salesResponse.ok ||
        !supplierResponse.ok
      ) {
        throw new Error('Unable to load purchase data')
      }

      const [
        productData,
        purchaseData,
        salesData,
        supplierData
      ] = await Promise.all([
        productResponse.json(),
        purchaseResponse.json(),
        salesResponse.json(),
        supplierResponse.json()
      ])

      setProducts(productData)
      setPurchases(purchaseData)
      setSales(salesData)
      setSuppliers(supplierData)

      if (productData.length > 0) {
        setProductId(current =>
          current || String(productData[0].id)
        )
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const selectedProduct = products.find(
    product => product.id === Number(productId)
  )

  const selectedProductPurchases = purchases
    .filter(p => p.product_id === Number(productId))
    .reduce((sum, p) => sum + Number(p.quantity_added || 0), 0)

  const selectedProductSales = sales
    .filter(s => s.product_id === Number(productId))
    .reduce((sum, s) => sum + Number(s.quantity_sold || 0), 0)

  const currentStock = Number(selectedProduct?.stock_quantity || 0)
  const quantityToAdd = Number(quantity || 0)
  const stockAfterPurchase = currentStock + quantityToAdd

  const totalPurchasedUnits = purchases.reduce(
    (sum, purchase) =>
      sum + Number(purchase.quantity_added || 0), 0
  )

  const totalPurchaseCost = purchases.reduce(
    (sum, purchase) =>
      sum + Number(purchase.purchase_cost || 0), 0
  )

  const totalSoldUnits = sales.reduce(
    (sum, sale) =>
      sum + Number(sale.quantity_sold || 0), 0
  )

  async function recordPurchase(e) {
    e.preventDefault()

    if (loading) return

    setMessage('')
    setError('')

    // Supplier validation
    if (!supplier.trim()) {
      setError('Please select a supplier.')
      return
    }

    if (!productId || !Number.isInteger(quantityToAdd) ||
        quantityToAdd <= 0 || !cost || Number(cost) <= 0) {
      setError('Please enter valid purchase details.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/purchases/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          product_id: Number(productId),
          quantity_added: quantityToAdd,
          purchase_cost: Number(cost),
          supplier_name: supplier.trim()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        if (
          response.status === 404 &&
          String(data.detail || '').toLowerCase().includes('supplier')
        ) {
          throw new Error(
            'Supplier not found. Please register this supplier first.'
          )
        }

        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Unable to record purchase'
        )
      }

      setMessage(
        `Purchase successful! ${data.product_name}: ${data.remaining_stock} units available.`
      )

      setQuantity('')
      setCost('')
      setSupplier('')

      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const sortedPurchases = useMemo(() => {
    return [...purchases].reverse()
  }, [purchases])

  return (
    <div className="purchases-page">
      <div className="products-heading purchases-heading">
        <div>
          <h1>Purchase Management</h1>
          <p>Manage stock purchases and monitor available inventory.</p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      {message && <p className="product-message">{message}</p>}
      {error && <p className="sales-error">{error}</p>}

      <div className="purchase-summary-grid">
        <div className="purchase-summary-card">
          <span>Total Purchase Records</span>
          <h2>{purchases.length}</h2>
          <p>All recorded purchases</p>
        </div>

        <div className="purchase-summary-card">
          <span>Total Units Purchased</span>
          <h2>{totalPurchasedUnits.toLocaleString('en-IN')}</h2>
          <p>Stock received</p>
        </div>

        <div className="purchase-summary-card">
          <span>Total Units Sold</span>
          <h2>{totalSoldUnits.toLocaleString('en-IN')}</h2>
          <p>Stock sold to customers</p>
        </div>

        <div className="purchase-summary-card">
          <span>Total Purchase Cost</span>
          <h2>₹{totalPurchaseCost.toLocaleString('en-IN')}</h2>
          <p>Total purchase expenditure</p>
        </div>
      </div>

      <div className="purchase-form-card">
        <div className="purchase-section-heading">
          <div>
            <h2>Record New Purchase</h2>
            <p>Add new stock to your inventory.</p>
          </div>
        </div>

        <form onSubmit={recordPurchase}>
          <div className="purchase-form-grid">
            <div>
              <label>Select Product</label>
              <select
                value={productId}
                onChange={e => setProductId(e.target.value)}
                required
              >
                <option value="">Select Product</option>
                {products.map(product => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Quantity to Add</label>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                placeholder="Enter quantity"
                required
              />
            </div>

            <div>
              <label>Total Purchase Cost (₹)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={cost}
                onChange={e => setCost(e.target.value)}
                placeholder="Enter total cost"
                required
              />
            </div>

            <div>
              <label>Supplier Name</label>
              <input
                type="text"
                list="registered-suppliers"
                value={supplier}
                onChange={e => {
                  setSupplier(e.target.value)
                  setError('')
                  setMessage('')
                }}
                placeholder="Select or type supplier name"
                autoComplete="off"
              />

              <datalist id="registered-suppliers">
                {suppliers.map(item => (
                  <option
                    key={item.id}
                    value={item.supplier_name}
                  />
                ))}
              </datalist>

              <small>
                Select a registered supplier or type its name.
              </small>
            </div>
          </div>

          {selectedProduct && (
            <div className="purchase-stock-panel">
              <h3>Stock Calculation</h3>

              <div className="purchase-stock-grid">
                <div>
                  <span>Current Stock</span>
                  <strong>{currentStock} Units</strong>
                </div>

                <div>
                  <span>Quantity to Add</span>
                  <strong className="purchase-positive">
                    +{quantityToAdd} Units
                  </strong>
                </div>

                <div>
                  <span>After Purchase</span>
                  <strong className="purchase-positive">
                    {stockAfterPurchase} Units
                  </strong>
                </div>
              </div>

              <div className="purchase-stock-extra">
                <div>
                  <span>Total Purchased (This Product)</span>
                  <strong>{selectedProductPurchases} Units</strong>
                </div>

                <div>
                  <span>Total Sold (This Product)</span>
                  <strong>{selectedProductSales} Units</strong>
                </div>

                <div>
                  <span>Current Remaining Stock</span>
                  <strong>{currentStock} Units</strong>
                </div>
              </div>

              <p className="purchase-stock-note">
                Remaining stock reflects the current quantity in inventory
                after recorded purchases and sales.
              </p>
            </div>
          )}

          <div className="purchase-submit-area">
            <button
              type="submit"
              disabled={loading || products.length === 0}
            >
              {loading ? 'Recording Purchase...' : '+ Add Stock'}
            </button>
          </div>
        </form>
      </div>

      <div className="purchase-history-card">
        <div className="purchase-section-heading">
          <div>
            <h2>Purchase History</h2>
            <p>{purchases.length} purchase records</p>
          </div>
        </div>

        <div className="product-table-wrapper">
          <table className="product-table">
            <thead>
              <tr>
                <th>Purchase ID</th>
                <th>Product</th>
                <th>Quantity Added</th>
                <th>Purchase Cost</th>
                <th>Supplier</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {sortedPurchases.map(purchase => (
                <tr key={purchase.id}>
                  <td>#{purchase.id}</td>
                  <td>
                    {products.find(
                      p => p.id === purchase.product_id
                    )?.name || `Product ${purchase.product_id}`}
                  </td>
                  <td>
                    <strong className="purchase-positive">
                      +{purchase.quantity_added}
                    </strong>
                  </td>
                  <td>
                    ₹{Number(purchase.purchase_cost).toLocaleString('en-IN')}
                  </td>
                  <td>{purchase.supplier_name || 'Not specified'}</td>
                  <td>{purchase.purchase_date}</td>
                </tr>
              ))}

              {purchases.length === 0 && (
                <tr>
                  <td colSpan="6">No purchases recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Purchases
