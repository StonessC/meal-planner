import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function SetupPage() {
  const { household, createHousehold, joinHousehold } = useAuth()
  const [mode, setMode] = useState(null) // 'create' or 'join'
  const [name, setName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (household) {
    return <Navigate to="/" replace />
  }

  async function handleCreate(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await createHousehold(name || 'My Household')

    setSubmitting(false)
    if (error) {
      setError(error.message)
    }
  }

  async function handleJoin(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await joinHousehold(inviteCode)

    setSubmitting(false)
    if (error) {
      setError(error.message)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome!</h1>
          <p className="text-gray-600 mt-2">Let's set up your household</p>
        </div>

        {!mode ? (
          <div className="space-y-3">
            <button
              onClick={() => setMode('create')}
              className="w-full bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-left hover:border-primary-300 transition-colors"
            >
              <h3 className="font-semibold text-gray-900">Create a new household</h3>
              <p className="text-sm text-gray-500 mt-1">
                Start fresh with your own recipe collection
              </p>
            </button>

            <button
              onClick={() => setMode('join')}
              className="w-full bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-left hover:border-primary-300 transition-colors"
            >
              <h3 className="font-semibold text-gray-900">Join an existing household</h3>
              <p className="text-sm text-gray-500 mt-1">
                Use an invite code to join someone else's household
              </p>
            </button>
          </div>
        ) : mode === 'create' ? (
          <form onSubmit={handleCreate} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="text-sm text-gray-500 hover:text-gray-700 mb-4"
            >
              ← Back
            </button>

            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Household name (optional)
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Household"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-shadow"
            />

            {error && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-4 px-4 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Creating...' : 'Create household'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="text-sm text-gray-500 hover:text-gray-700 mb-4"
            >
              ← Back
            </button>

            <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
              Invite code
            </label>
            <input
              id="code"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="Enter invite code"
              required
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-shadow"
            />

            {error && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-4 px-4 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Joining...' : 'Join household'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
