
import { useEffect, useState } from 'react'
import './App.css'

const API = 'http://127.0.0.1:8000'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('Staff')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function request(url, options = {}) {
    const response = await fetch(`${API}${url}`, options)
    const data = await response.json()

    if (!response.ok) throw new Error(data.detail || 'Request failed')
    return data
  }

  async function loadUsers() {
    try {
      const data = await request('/api/auth/users')
      setUsers(data)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  async function createUser(e) {
    e.preventDefault()
    setMessage('')
    setError('')

    try {
      await request('/api/auth/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          username,
          password,
          role
        })
      })

      setMessage('User created successfully')
      setFullName('')
      setUsername('')
      setPassword('')
      setRole('Staff')
      loadUsers()

    } catch (err) {
      setError(err.message)
    }
  }

  async function toggleStatus(id) {
    try {
      await request(`/api/auth/users/${id}/status`, {
        method: 'PATCH'
      })
      loadUsers()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="user-management">
      <h1>User Management</h1>
      <p>Create and manage Manager and Staff accounts.</p>

      <form className="user-form" onSubmit={createUser}>
        <h2>Create New User</h2>

        <input
          placeholder="Full Name"
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          required
          minLength={2}
        />

        <input
          placeholder="Username"
          value={username}
          onChange={e => setUsername(e.target.value)}
          required
          minLength={3}
        />

        <input
          type="password"
          placeholder="Password (minimum 8 characters)"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
          minLength={8}
        />

        <select value={role} onChange={e => setRole(e.target.value)}>
          <option value="Staff">Staff</option>
          <option value="Manager">Manager</option>
        </select>

        <button type="submit">Create User</button>
      </form>

      {message && <p className="auth-success">{message}</p>}
      {error && <p className="auth-error">{error}</p>}

      <div className="user-table-wrap">
        <table className="user-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td>{user.full_name}</td>
                <td>{user.username}</td>
                <td>{user.role}</td>
                <td>{user.is_active ? 'Active' : 'Inactive'}</td>
                <td>
                  {user.role === 'Admin' ? (
                    'Protected'
                  ) : (
                    <button onClick={() => toggleStatus(user.id)}>
                      {user.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
