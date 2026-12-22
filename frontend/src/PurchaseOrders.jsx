
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api'

function PurchaseOrders() {
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])

  const [supplierName, setSupplierName] = useState('')
  const [expectedDate, setExpectedDate] = useState('')
  const [selectedProduct, setSelectedProduct] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [unitCost, setUnitCost] = useState('')
  const [orderItems, setOrderItems] = useState([])

  const [receiveQuantities, setReceiveQuantities] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Calculate remaining quantity from ordered and received quantities.
  function getRemaining(item) {
    return Math.max(
      0,
      Number(item.quantity_ordered) - Number(item.quantity_received)
    )
  }

  async function request(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.detail || data.message || 'Something went wrong'
      )
    }

    return data
  }

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      const [supplierData, productData, orderData] = await Promise.all([
        request(`${API_URL}/suppliers/`),
        request(`${API_URL}/products/`),
        request(`${API_URL}/purchase-orders/`)
      ])

      setSuppliers(
        Array.isArray(supplierData)
          ? supplierData
          : supplierData.suppliers || []
      )

      setProducts(
        Array.isArray(productData)
          ? productData
          : productData.products || []
      )

      setOrders(orderData.orders || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  function addItem() {
    setMessage('')
    setError('')

    if (!selectedProduct || !quantity || !unitCost) {
      setError('Please select a product, quantity and unit cost.')
      return
    }

    const product = products.find(
      item => item.id === Number(selectedProduct)
    )

    if (!product) {
      setError('Selected product not found.')
      return
    }

    if (orderItems.some(item => item.product_id === product.id)) {
      setError('This product is already added to the order.')
      return
    }

    setOrderItems(current => [
      ...current,
      {
        product_id: product.id,
        product_name: product.name,
        quantity: Number(quantity),
        unit_cost: Number(unitCost)
      }
    ])

    setSelectedProduct('')
    setQuantity(1)
    setUnitCost('')
  }

  function removeItem(productId) {
    setOrderItems(current =>
      current.filter(item => item.product_id !== productId)
    )
  }

  const totalCost = orderItems.reduce(
    (total, item) => total + item.quantity * item.unit_cost,
    0
  )

  async function createOrder(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!supplierName) {
      setError('Please select a supplier.')
      return
    }

    if (orderItems.length === 0) {
      setError('Please add at least one product.')
      return
    }

    try {
      setSaving(true)

      const payload = {
        supplier_name: supplierName,
        expected_delivery_date: expectedDate || null,
        items: orderItems.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_cost: item.unit_cost
        }))
      }

      await request(`${API_URL}/purchase-orders/`, {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      setMessage('Purchase order created successfully!')
      setSupplierName('')
      setExpectedDate('')
      setOrderItems([])

      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function receiveStock(order, item) {
    setMessage('')
    setError('')

    const remaining = getRemaining(item)

    const quantityToReceive = Number(
      receiveQuantities[item.item_id] ?? remaining
    )

    if (
      !Number.isInteger(quantityToReceive) ||
      quantityToReceive <= 0 ||
      quantityToReceive > remaining
    ) {
      setError(`Enter a quantity between 1 and ${remaining}.`)
      return
    }

    try {
      setSaving(true)

      await request(
        `${API_URL}/purchase-orders/${order.id}/receive`,
        {
          method: 'POST',
          body: JSON.stringify({
            items: [{
              item_id: item.item_id,
              quantity_received: quantityToReceive
            }]
          })
        }
      )

      setMessage(`${quantityToReceive} units received successfully!`)
      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function cancelOrder(orderId) {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return
    }

    setMessage('')
    setError('')

    try {
      setSaving(true)

      await request(
        `${API_URL}/purchase-orders/${orderId}/cancel`,
        { method: 'PATCH' }
      )

      setMessage('Purchase order cancelled successfully.')
      await loadData()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function statusClass(status) {
    if (status === 'Received') return 'po-status received'
    if (status === 'Partially Received') return 'po-status partial'
    if (status === 'Cancelled') return 'po-status cancelled'
    return 'po-status pending'
  }

  if (loading) {
    return <div className="po-page"><p>Loading purchase orders...</p></div>
  }

  return (
    <div className="po-page">
      <div className="po-header">
        <div>
          <h1>Purchase Orders</h1>
          <p>Create supplier orders and track stock deliveries.</p>
        </div>

        <button className="po-button secondary" onClick={loadData}>
          ↻ Refresh
        </button>
      </div>

      {message && <div className="po-message success">{message}</div>}
      {error && <div className="po-message error">{error}</div>}

      <div className="po-stats">
        <div className="po-stat">
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </div>

        <div className="po-stat">
          <span>Pending</span>
          <strong>
            {orders.filter(order => order.status === 'Pending').length}
          </strong>
        </div>

        <div className="po-stat">
          <span>Partially Received</span>
          <strong>
            {orders.filter(order => order.status === 'Partially Received').length}
          </strong>
        </div>

        <div className="po-stat">
          <span>Received</span>
          <strong>
            {orders.filter(order => order.status === 'Received').length}
          </strong>
        </div>
      </div>

      <section className="po-card">
        <h2>Create New Purchase Order</h2>
        <p className="po-muted">
          Select a registered supplier and add the products you want to order.
        </p>

        <form onSubmit={createOrder}>
          <div className="po-form-grid">
            <div className="po-field">
              <label>Supplier</label>
              <select
                value={supplierName}
                onChange={event => setSupplierName(event.target.value)}
                required
              >
                <option value="">Select Supplier</option>
                {suppliers.map(supplier => (
                  <option key={supplier.id} value={supplier.supplier_name}>
                    {supplier.supplier_name}
                  </option>
                ))}
              </select>
              {suppliers.length === 0 && (
                <small>Add a supplier in the Suppliers page first.</small>
              )}
            </div>

            <div className="po-field">
              <label>Expected Delivery Date</label>
              <input
                type="date"
                value={expectedDate}
                onChange={event => setExpectedDate(event.target.value)}
              />
            </div>
          </div>

          <div className="po-add-product">
            <h3>Add Products</h3>

            <div className="po-form-grid four">
              <div className="po-field">
                <label>Product</label>
                <select
                  value={selectedProduct}
                  onChange={event => {
                    const id = event.target.value
                    setSelectedProduct(id)

                    const product = products.find(
                      item => item.id === Number(id)
                    )

                    if (product) {
                      setUnitCost(String(product.price))
                    } else {
                      setUnitCost('')
                    }
                  }}
                >
                  <option value="">Select Product</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>
                      {product.name} (Stock: {product.stock_quantity})
                    </option>
                  ))}
                </select>
              </div>

              <div className="po-field">
                <label>Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={event => setQuantity(event.target.value)}
                />
              </div>

              <div className="po-field">
                <label>Unit Cost (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={unitCost}
                  onChange={event => setUnitCost(event.target.value)}
                  placeholder="Enter cost"
                />
              </div>

              <button
                type="button"
                className="po-button"
                onClick={addItem}
              >
                + Add Product
              </button>
            </div>
          </div>

          {orderItems.length > 0 && (
            <div className="po-table-wrap">
              <table className="po-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Unit Cost</th>
                    <th>Total</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orderItems.map(item => (
                    <tr key={item.product_id}>
                      <td>{item.product_name}</td>
                      <td>{item.quantity}</td>
                      <td>₹{item.unit_cost.toFixed(2)}</td>
                      <td>
                        ₹{(item.quantity * item.unit_cost).toFixed(2)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="po-remove"
                          onClick={() => removeItem(item.product_id)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="po-total">
                Estimated Order Total: ₹{totalCost.toLocaleString('en-IN', {
                  minimumFractionDigits: 2
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="po-button create"
            disabled={saving || orderItems.length === 0 || !supplierName}
          >
            {saving ? 'Creating...' : 'Create Purchase Order'}
          </button>
        </form>
      </section>

      <section className="po-card">
        <div className="po-section-heading">
          <div>
            <h2>Purchase Order History</h2>
            <p className="po-muted">Track your orders and received stock.</p>
          </div>
          <span className="po-count">{orders.length} Orders</span>
        </div>

        {orders.length === 0 ? (
          <div className="po-empty">
            <h3>No Purchase Orders Yet</h3>
            <p>Create your first purchase order using the form above.</p>
          </div>
        ) : (
          <div className="po-order-list">
            {orders.map(order => (
              <article className="po-order" key={order.id}>
                <div className="po-order-header">
                  <div>
                    <h3>{order.order_number}</h3>
                    <p>{order.supplier_name}</p>
                  </div>

                  <span className={statusClass(order.status)}>
                    {order.status}
                  </span>
                </div>

                <div className="po-order-info">
                  <div>
                    <small>Order Date</small>
                    <strong>{order.order_date}</strong>
                  </div>

                  <div>
                    <small>Expected Delivery</small>
                    <strong>{order.expected_delivery_date || 'Not set'}</strong>
                  </div>

                  <div>
                    <small>Order Value</small>
                    <strong>
                      ₹{Number(order.total_cost).toLocaleString('en-IN', {
                        minimumFractionDigits: 2
                      })}
                    </strong>
                  </div>
                </div>

                <div className="po-table-wrap">
                  <table className="po-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Ordered</th>
                        <th>Received</th>
                        <th>Remaining</th>
                        <th>Unit Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map(item => (
                        <tr key={item.item_id}>
                          <td>{item.product_name}</td>
                          <td>{item.quantity_ordered}</td>
                          <td>{item.quantity_received}</td>
                          <td>{getRemaining(item)}</td>
                          <td>₹{Number(item.unit_cost).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {order.status !== 'Received' &&
                  order.status !== 'Cancelled' && (
                    <div className="po-receive-section">
                      <h4>Receive Stock</h4>

                      {order.items
                        .filter(item => getRemaining(item) > 0)
                        .map(item => {
                          const remaining = getRemaining(item)

                          return (
                            <div className="po-receive-row" key={item.item_id}>
                              <div>
                                <strong>{item.product_name}</strong>
                                <small>{remaining} units remaining</small>
                              </div>

                              <input
                                type="number"
                                min="1"
                                max={remaining}
                                value={
                                  receiveQuantities[item.item_id] ?? remaining
                                }
                                onChange={event =>
                                  setReceiveQuantities(current => ({
                                    ...current,
                                    [item.item_id]: event.target.value
                                  }))
                                }
                              />

                              <button
                                type="button"
                                className="po-button small"
                                disabled={saving}
                                onClick={() => receiveStock(order, item)}
                              >
                                {saving ? 'Receiving...' : 'Receive'}
                              </button>
                            </div>
                          )
                        })}
                    </div>
                  )}

                {order.status === 'Pending' && (
                  <div className="po-order-actions">
                    <button
                      className="po-button danger"
                      disabled={saving}
                      onClick={() => cancelOrder(order.id)}
                    >
                      Cancel Order
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default PurchaseOrders
