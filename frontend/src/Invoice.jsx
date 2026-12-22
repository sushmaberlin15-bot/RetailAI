
import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://127.0.0.1:8000'

function Invoice() {
  const [invoices, setInvoices] = useState([])
  const [search, setSearch] = useState('')
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`

  async function loadInvoices() {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('retailai-token')

      const response = await fetch(
        `${API_URL}/api/sales/invoices/`,
        {
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {}
        }
      )

      if (!response.ok) {
        throw new Error('Unable to load invoices')
      }

      const data = await response.json()
      setInvoices(Array.isArray(data) ? data : [])

    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInvoices()
  }, [])

  const filteredInvoices = invoices.filter((invoice) => {
    const keyword = search.toLowerCase()

    const productNames = (invoice.items || [])
      .map(item => item.product_name || '')
      .join(' ')
      .toLowerCase()

    return (
      (invoice.invoice_number || '').toLowerCase().includes(keyword) ||
      (invoice.customer_name || '').toLowerCase().includes(keyword) ||
      productNames.includes(keyword)
    )
  })

  const totalRevenue = invoices.reduce(
    (sum, invoice) => sum + Number(invoice.total_amount || 0),
    0
  )

  const totalItems = invoices.reduce(
    (sum, invoice) =>
      sum + (invoice.items || []).reduce(
        (itemSum, item) =>
          itemSum + Number(item.quantity_sold || 0),
        0
      ),
    0
  )

  function printInvoice(invoice) {
    setSelectedInvoice(invoice)

    setTimeout(() => {
      window.print()
    }, 400)
  }

  return (
    <div className="invoice-page">

      <div className="invoice-heading">
        <div>
          <h2>Invoice Management</h2>
          <p>View, search and print customer invoices.</p>
        </div>

        <button onClick={loadInvoices}>
          ↻ Refresh
        </button>
      </div>

      <div className="invoice-summary">

        <div className="invoice-card">
          <h3>Total Invoices</h3>
          <h2>{invoices.length}</h2>
        </div>

        <div className="invoice-card">
          <h3>Total Revenue</h3>
          <h2>{formatCurrency(totalRevenue)}</h2>
        </div>

        <div className="invoice-card">
          <h3>Products Sold</h3>
          <h2>{totalItems}</h2>
        </div>

      </div>

      <div className="invoice-toolbar">
        <input
          type="text"
          placeholder="Search invoice, customer or product..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p>Loading invoices...</p>
      ) : error ? (
        <p>{error}</p>
      ) : (
        <div className="invoice-table-card">

          <table className="invoice-table">
            <thead>
              <tr>
                <th>Invoice No.</th>
                <th>Customer</th>
                <th>Products</th>
                <th>Items</th>
                <th>Date</th>
                <th>Total Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    No invoice records found.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <strong>{invoice.invoice_number}</strong>
                    </td>

                    <td>{invoice.customer_name}</td>

                    <td>
                      {(invoice.items || [])
                        .map(item => item.product_name)
                        .join(', ')}
                    </td>

                    <td>
                      {(invoice.items || []).length}
                    </td>

                    <td>{invoice.sale_date}</td>

                    <td>
                      {formatCurrency(invoice.total_amount)}
                    </td>

                    <td>
                      <button
                        onClick={() => printInvoice(invoice)}
                      >
                        Print Invoice
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

        </div>
      )}

      {/* Printable Invoice */}

      <div className="print-invoice">

        {selectedInvoice && (
          <>
            <div className="print-invoice-header">
              <h1>RETAILAI</h1>
              <h2>SALES INVOICE</h2>

              <p>
                Invoice No: {selectedInvoice.invoice_number}
              </p>

              <p>
                Date: {selectedInvoice.sale_date}
              </p>

              <p>
                Customer: {selectedInvoice.customer_name}
              </p>
            </div>

            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Amount</th>
                </tr>
              </thead>

              <tbody>
                {(selectedInvoice.items || []).map((item, index) => (
                  <tr key={index}>
                    <td>{item.product_name}</td>
                    <td>{item.quantity_sold}</td>
                    <td>{formatCurrency(item.unit_price)}</td>
                    <td>{formatCurrency(item.total_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="invoice-total">
              <h2>
                Grand Total: {formatCurrency(
                  selectedInvoice.total_amount
                )}
              </h2>
            </div>

            <div className="invoice-thanks">
              <p>Thank you for shopping with us!</p>
              <p>Visit Again!</p>
            </div>
          </>
        )}

      </div>

    </div>
  )
}

export default Invoice
