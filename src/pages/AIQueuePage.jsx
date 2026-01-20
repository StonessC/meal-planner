import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAIRecipes } from '../hooks/useAIRecipes'
import { AI_QUEUE_STATUS } from '../lib/constants'

const STATUS_TABS = [
  { key: 'pending', label: 'New Suggestions' },
  { key: 'try_this_week', label: 'Try This Week' },
  { key: 'tried', label: 'Tried' },
  { key: 'approved', label: 'Approved' }
]

export default function AIQueuePage() {
  const {
    queue,
    pendingRecipes,
    tryThisWeekRecipes,
    triedRecipes,
    approvedRecipes,
    loading,
    generating,
    generateSuggestions,
    updateStatus,
    submitFeedback,
    approveToLibrary,
    rejectRecipe,
    deleteFromQueue
  } = useAIRecipes()

  const [activeTab, setActiveTab] = useState('pending')
  const [feedbackModal, setFeedbackModal] = useState(null)
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackRating, setFeedbackRating] = useState(3)

  async function handleGenerate() {
    await generateSuggestions()
  }

  async function handleTryThisWeek(id) {
    await updateStatus(id, AI_QUEUE_STATUS.TRY_THIS_WEEK)
  }

  async function handleSubmitFeedback() {
    if (!feedbackModal) return
    await submitFeedback(feedbackModal.id, feedbackText, feedbackRating)
    setFeedbackModal(null)
    setFeedbackText('')
    setFeedbackRating(3)
  }

  async function handleApprove(id) {
    const { error } = await approveToLibrary(id)
    if (!error) {
      // Recipe added to library
    }
  }

  async function handleReject(id) {
    if (confirm('Reject this recipe? It will be removed from the queue.')) {
      await rejectRecipe(id)
    }
  }

  const tabRecipes = {
    pending: pendingRecipes,
    try_this_week: tryThisWeekRecipes,
    tried: triedRecipes,
    approved: approvedRecipes
  }

  const currentRecipes = tabRecipes[activeTab] || []

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Recipe Suggestions</h1>
          <p className="text-sm text-gray-500 mt-1">
            AI-generated recipes to try
          </p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          {generating ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Generating...
            </>
          ) : (
            <>
              <SparklesIcon className="w-4 h-4" />
              Get Suggestions
            </>
          )}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg overflow-x-auto">
        {STATUS_TABS.map(tab => {
          const count = tabRecipes[tab.key]?.length || 0
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 min-w-0 px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
              {count > 0 && (
                <span className="ml-1 text-xs text-gray-400">({count})</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Recipe list */}
      {currentRecipes.length > 0 ? (
        <div className="space-y-4">
          {currentRecipes.map(recipe => {
            const totalTime = (recipe.prep_time || 0) + (recipe.cook_time || 0)

            return (
              <div
                key={recipe.id}
                className="bg-white rounded-xl border border-gray-200 p-4"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{recipe.name}</h3>
                    {recipe.description && (
                      <p className="text-sm text-gray-500 mt-1">{recipe.description}</p>
                    )}
                  </div>
                  {recipe.feedback_rating && (
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <span
                          key={star}
                          className={star <= recipe.feedback_rating ? 'text-yellow-400' : 'text-gray-300'}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 mb-4 text-sm">
                  {totalTime > 0 && (
                    <span className="bg-gray-100 px-2 py-0.5 rounded">{totalTime} min</span>
                  )}
                  {recipe.cuisine && (
                    <span className="bg-gray-100 px-2 py-0.5 rounded">{recipe.cuisine}</span>
                  )}
                  {recipe.protein_type && (
                    <span className="bg-gray-100 px-2 py-0.5 rounded">{recipe.protein_type}</span>
                  )}
                </div>

                {/* Ingredients preview */}
                {recipe.ingredients?.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-1">Ingredients</h4>
                    <p className="text-sm text-gray-500">
                      {recipe.ingredients.slice(0, 5).map(ing =>
                        typeof ing === 'string' ? ing : ing.name
                      ).join(', ')}
                      {recipe.ingredients.length > 5 && ` +${recipe.ingredients.length - 5} more`}
                    </p>
                  </div>
                )}

                {/* Feedback */}
                {recipe.feedback && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">{recipe.feedback}</p>
                  </div>
                )}

                {/* Actions based on status */}
                <div className="flex flex-wrap gap-2">
                  {activeTab === 'pending' && (
                    <>
                      <button
                        onClick={() => handleTryThisWeek(recipe.id)}
                        className="px-3 py-1.5 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 transition-colors"
                      >
                        Try This Week
                      </button>
                      <button
                        onClick={() => handleReject(recipe.id)}
                        className="px-3 py-1.5 text-gray-600 text-sm hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        Not Interested
                      </button>
                    </>
                  )}

                  {activeTab === 'try_this_week' && (
                    <>
                      <button
                        onClick={() => setFeedbackModal(recipe)}
                        className="px-3 py-1.5 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 transition-colors"
                      >
                        Submit Feedback
                      </button>
                      <button
                        onClick={() => updateStatus(recipe.id, AI_QUEUE_STATUS.PENDING)}
                        className="px-3 py-1.5 text-gray-600 text-sm hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        Move Back
                      </button>
                    </>
                  )}

                  {activeTab === 'tried' && (
                    <>
                      <button
                        onClick={() => handleApprove(recipe.id)}
                        className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                      >
                        Add to Library
                      </button>
                      <button
                        onClick={() => handleReject(recipe.id)}
                        className="px-3 py-1.5 text-gray-600 text-sm hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {activeTab === 'approved' && (
                    <Link
                      to="/recipes"
                      className="px-3 py-1.5 text-primary-600 text-sm hover:bg-primary-50 rounded-lg transition-colors"
                    >
                      View in Library →
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500">
          <SparklesIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No recipes in this category</p>
          {activeTab === 'pending' && (
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="mt-4 text-primary-600 hover:text-primary-700"
            >
              Generate some suggestions
            </button>
          )}
        </div>
      )}

      {/* Feedback Modal */}
      {feedbackModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              How was {feedbackModal.name}?
            </h2>

            {/* Rating */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    onClick={() => setFeedbackRating(star)}
                    className={`text-2xl ${
                      star <= feedbackRating ? 'text-yellow-400' : 'text-gray-300'
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            {/* Feedback text */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (optional)
              </label>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="What did you think? Any modifications?"
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setFeedbackModal(null)
                  setFeedbackText('')
                  setFeedbackRating(3)
                }}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitFeedback}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SparklesIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  )
}
