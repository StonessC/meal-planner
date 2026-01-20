import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useRecipes } from '../hooks/useRecipes'
import RecipeList from '../components/recipes/RecipeList'
import RecipeForm from '../components/recipes/RecipeForm'

export default function RecipesPage() {
  const location = useLocation()
  const { recipes, loading, createRecipe, toggleFavorite, adjustRating } = useRecipes()
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Check if we should open form from navigation state
  useEffect(() => {
    if (location.state?.openForm) {
      setShowForm(true)
      // Clear the state so it doesn't reopen on refresh
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  async function handleCreate(data) {
    setSubmitting(true)
    const { error } = await createRecipe(data)
    setSubmitting(false)

    if (!error) {
      setShowForm(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 md:ml-48">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Recipes</h1>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          Add Recipe
        </button>
      </div>

      {showForm ? (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Add New Recipe</h2>
          <RecipeForm
            onSubmit={handleCreate}
            onCancel={() => setShowForm(false)}
            submitting={submitting}
          />
        </div>
      ) : (
        <RecipeList
          recipes={recipes}
          loading={loading}
          onToggleFavorite={toggleFavorite}
          onAdjustRating={adjustRating}
        />
      )}
    </div>
  )
}

function PlusIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  )
}
