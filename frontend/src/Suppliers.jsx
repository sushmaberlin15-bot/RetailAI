
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000/api'

const emptyForm = {
  supplier_name: '',
  contact_person: '',
  phone: '',
  email: '',
  address: ''
}

function Suppliers() {
  const [suppliers, setSuppliers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function loadSuppliers() {
    try {
      const response = await fetch(`${API_URL}/suppliers/`)
      if (!response.ok) throw new Error('Unable to load suppliers')

      const data = await response.json()
      setSuppliers(data)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadSuppliers()
  }, [])

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return

    setLoading(true)
    setMessage('')
    setError('')

    try {
      const url = editingId
        ? `${API_URL}/suppliers/${editingId}`
        : `${API_URL}/suppliers/`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...form,
          contact_person: form.contact_person || null,
          phone: form.phone || null,
          email: form.email || null,
          address: form.address || null
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Unable to save supplier')
      }

      setMessage(
        editingId
          ? 'Supplier updated successfully!'
          : 'Supplier added successfully!'
      )

      setForm(emptyForm)
      setEditingId(null)
      await loadSuppliers()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function editSupplier(supplier) {
    setForm({
      supplier_name: supplier.supplier_name || '',
      contact_person: supplier.contact_person || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || ''
    })

    setEditingId(supplier.id)
    setMessage('')
    setError('')
  }

  async function deleteSupplier(id) {
    if (!window.confirm('Are you sure you want to delete this supplier?')) {
      return
    }

    setError('')
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/suppliers/${id}`, {
        method: 'DELETE'
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Unable to delete supplier')
      }

      setMessage('Supplier deleted successfully!')

      if (editingId === id) {
        setEditingId(null)
        setForm(emptyForm)
      }

      await loadSuppliers()
    } catch (err) {
      setError(err.message)
    }
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
    setMessage('')
    setError('')
  }

  return (
    <div className="suppliers-page">
      <div className="products-heading">
        <div>
          <h1>Supplier Management</h1>
          <p>Manage supplier details and contact information.</p>
        </div>

        <button onClick={loadSuppliers}>Refresh</button>
      </div>

      {message && <p className="product-message">{message}</p>}
      {error && <p className="sales-error">{error}</p>}

      <div className="report-stats">
        <div className="inventory-stat">
          <h3>Total Suppliers</h3>
          <h2>{suppliers.length}</h2>
        </div>
      </div>

      <div className="product-form">
        <h2>{editingId ? 'Edit Supplier' : 'Add New Supplier'}</h2>

        <form onSubmit={handleSubmit}>
          <div className="supplier-form-grid">
            <div>
              <label>Supplier Name *</label>
              <input
                name="supplier_name"
                value={form.supplier_name}
                onChange={handleChange}
                placeholder="Enter supplier name"
                minLength="2"
                required
              />
            </div>

            <div>
              <label>Contact Person</label>
              <input
                name="contact_person"
                value={form.contact_person}
                onChange={handleChange}
                placeholder="Enter contact person"
              />
            </div>

            <div>
              <label>Phone Number</label>
              <input
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
              />
            </div>

            <div>
              <label>Email Address</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter email address"
              />
            </div>

            <div className="supplier-address">
              <label>Address</label>
              <textarea
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter supplier address"
                rows="3"
              />
            </div>
          </div>

          <div className="product-form-actions">
            <button type="submit" disabled={loading}>
              {loading
                ? 'Saving...'
                : editingId
                  ? 'Update Supplier'
                  : 'Add Supplier'}
            </button>

            {editingId && (
              <button type="button" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="product-table-card">
        <h2>Supplier Directory ({suppliers.length})</h2>

        <div className="product-table-wrapper">
          <table className="product-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Supplier Name</th>
                <th>Contact Person</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Address</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {suppliers.map(supplier => (
                <tr key={supplier.id}>
                  <td>{supplier.id}</td>
                  <td>{supplier.supplier_name}</td>
                  <td>{supplier.contact_person || '-'}</td>
                  <td>{supplier.phone || '-'}</td>
                  <td>{supplier.email || '-'}</td>
                  <td>{supplier.address || '-'}</td>
                  <td>
                    <div className="supplier-actions">
                      <button onClick={() => editSupplier(supplier)}>
                        Edit
                      </button>

                      <button
                        className="supplier-delete"
                        onClick={() => deleteSupplier(supplier.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {suppliers.length === 0 && (
                <tr>
                  <td colSpan="7">No suppliers added yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Suppliers
