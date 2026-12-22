
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000'

function ActivityHistory() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('All')

  async function loadLogs() {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('retailai-token')

      const response = await fetch(
        `${API_URL}/api/activity-logs/`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Unable to load activity history')
      }

      const data = await response.json()
      setLogs(data.logs || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLogs()
  }, [])

  const filteredLogs = logs.filter(log => {
    const matchesSearch =
      log.username.toLowerCase().includes(search.toLowerCase()) ||
      log.module.toLowerCase().includes(search.toLowerCase()) ||
      log.description.toLowerCase().includes(search.toLowerCase())

    const matchesAction =
      actionFilter === 'All' || log.action === actionFilter

    return matchesSearch && matchesAction
  })

  function exportCSV() {
    const headers = [
      'Username',
      'Role',
      'Action',
      'Module',
      'Description',
      'Date'
    ]

    const rows = filteredLogs.map(log => [
      log.username,
      log.user_role,
      log.action,
      log.module,
      log.description,
      new Date(log.created_at).toLocaleString()
    ])

    const csv = [headers, ...rows]
      .map(row =>
        row.map(value =>
          `"${String(value ?? '').replace(/"/g, '""')}"`
        ).join(',')
      )
      .join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'RetailAI_Activity_History.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  return (
    <div className="activity-page">

      <div className="activity-heading">
        <div>
          <h1>Activity History</h1>
          <p>Track user actions and system activities.</p>
        </div>

        <div className="activity-actions">
          <button onClick={loadLogs}>Refresh</button>
          <button onClick={exportCSV}>Export CSV</button>
        </div>
      </div>

      <div className="activity-summary">
        <div className="activity-card">
          <h3>Total Activities</h3>
          <h2>{logs.length}</h2>
        </div>

        <div className="activity-card">
          <h3>Create Actions</h3>
          <h2>{logs.filter(log => log.action === 'CREATE').length}</h2>
        </div>

        <div className="activity-card">
          <h3>Update Actions</h3>
          <h2>{logs.filter(log => log.action === 'UPDATE').length}</h2>
        </div>

        <div className="activity-card">
          <h3>Delete Actions</h3>
          <h2>{logs.filter(log => log.action === 'DELETE').length}</h2>
        </div>
      </div>

      <div className="activity-toolbar">
        <input
          type="text"
          placeholder="Search username, module or description..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select
          value={actionFilter}
          onChange={e => setActionFilter(e.target.value)}
        >
          <option value="All">All Actions</option>
          <option value="CREATE">Create</option>
          <option value="UPDATE">Update</option>
          <option value="DELETE">Delete</option>
        </select>
      </div>

      {loading ? (
        <p>Loading activity history...</p>
      ) : error ? (
        <p className="activity-error">{error}</p>
      ) : (
        <div className="activity-table-wrapper">
          <table className="activity-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Action</th>
                <th>Module</th>
                <th>Description</th>
                <th>Date & Time</th>
              </tr>
            </thead>

            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6">No activity records found.</td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id}>
                    <td>{log.username}</td>
                    <td>{log.user_role}</td>
                    <td>
                      <span className={`activity-badge ${log.action.toLowerCase()}`}>
                        {log.action}
                      </span>
                    </td>
                    <td>{log.module}</td>
                    <td>{log.description}</td>
                    <td>
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

    </div>
  )
}

export default ActivityHistory
