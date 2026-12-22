
import { useEffect, useState } from 'react'
import './App.css'

const API = 'http://127.0.0.1:8000'

export default function Login({ onLogin }) {
  const [setup, setSetup] = useState(false)
  const [checking, setChecking] = useState(true)
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch(`${API}/api/auth/status`)
      .then(res => res.json())
      .then(data => setSetup(data.needs_setup))
      .catch(() => setError('Backend is not running'))
      .finally(() => setChecking(false))
  }, [])

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const endpoint = setup ? 'setup-admin' : 'login'

      const body = setup
        ? { full_name: fullName, username, password }
        : { username, password }

      const response = await fetch(`${API}/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed')
      }

      localStorage.setItem('retailai-token', data.access_token)
      onLogin(data.user)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (checking) return <div className="auth-loading">Loading...</div>

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={submit}>
        <h1>RetailAI</h1>
        <p>Smart Retail Management System</p>

        <h2>{setup ? 'Create Admin Account' : 'Welcome Back'}</h2>

        {setup && (
          <input
            placeholder="Full Name"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            required
          />
        )}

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

        {error && <div className="auth-error">{error}</div>}

        <button disabled={loading}>
          {loading
            ? 'Please wait...'
            : setup
              ? 'Create Admin Account'
              : 'Login'}
        </button>

        {setup && (
          <small>The first account will have Admin access.</small>
        )}
      </form>
    </div>
  )
}
