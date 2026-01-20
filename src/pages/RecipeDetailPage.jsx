import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useRecipes } from '../hooks/useRecipes'
import RecipeForm from '../components/recipes/RecipeForm'

export default function RecipeDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { recipes, updateRecipe, deleteRecipe, toggleFavorite, adjustRating, markAsMade } = useRecipes()

  const [editing, setEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const recipe = recipes.find(r => r.id === id)

  if (!recipe) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">Recipe not found</p>
          <Link to="/recipes" className="text-primary-600 hover:text-primary-700">
            ← Back to recipes
          </Link>
        </div>
      </div>
    )
  }

  async function handleUpdate(data) {
    setSubmitting(true)
    const { error } = await updateRecipe(id, data)
    setSubmitting(false)

    if (!error) {
      setEditing(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete this recipe?')) return

    setDeleting(true)
    const { error } = await deleteRecipe(id)

    if (!error) {
      navigate('/recipes')
    } else {
      setDeleting(false)
    }
  }

  async function handleMarkAsMade() {
    await markAsMade(id)
  }

  const totalTime = recipe.total_time || (recipe.prep_time || 0) + (recipe.cook_time || 0)

  if (editing) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
        <Link to="/recipes" className="text-gray-600 hover:text-gray-900 mb-4 inline-block">
          ← Back to recipes
        </Link>
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h1 className="text-xl font-semibold text-gray-900 mb-4">Edit Recipe</h1>
          <RecipeForm
            recipe={recipe}
            onSubmit={handleUpdate}
            onCancel={() => setEditing(false)}
            submitting={submitting}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
      <Link to="/recipes" className="text-gray-600 hover:text-gray-900 mb-4 inline-block">
        ← Back to recipes
      </Link>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Header Image */}
        {recipe.image_url ? (
          <img
            src={recipe.image_url}
            alt={recipe.name}
            className="w-full h-64 object-cover"
          />
        ) : (
          <div className="w-full h-48 bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
            <span className="text-6xl">🍽️</span>
          </div>
        )}

        <div className="p-6">
          {/* Title and Actions */}
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{recipe.name}</h1>
              {recipe.description && (
                <p className="text-gray-600 mt-1">{recipe.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleFavorite(id)}
                className={`p-2 rounded-lg transition-colors ${
                  recipe.is_favorite
                    ? 'bg-red-50 text-red-500'
                    : 'bg-gray-100 text-gray-400 hover:text-red-500'
                }`}
              >
                <HeartIcon className="w-5 h-5" filled={recipe.is_favorite} />
              </button>
              <button
                onClick={() => setEditing(true)}
                className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
              >
                <EditIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-4 mb-6 text-sm">
            {totalTime > 0 && (
              <span className="flex items-center gap-1 text-gray-600">
                <ClockIcon className="w-4 h-4" />
                {totalTime} min total
                {recipe.prep_time > 0 && recipe.cook_time > 0 && (
                  <span className="text-gray-400">
                    ({recipe.prep_time} prep + {recipe.cook_time} cook)
                  </span>
                )}
              </span>
            )}
            {recipe.servings && (
              <span className="text-gray-600">
                Serves {recipe.servings}
              </span>
            )}
            {recipe.cuisine && (
              <span className="bg-gray-100 px-2 py-0.5 rounded">{recipe.cuisine}</span>
            )}
            {recipe.protein_type && (
              <span className="bg-gray-100 px-2 py-0.5 rounded">{recipe.protein_type}</span>
            )}
          </div>

          {/* Rating */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <button
                onClick={() => adjustRating(id, 1)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-green-600 transition-colors"
              >
                <ThumbUpIcon className="w-5 h-5" />
              </button>
              <span className={`font-medium ${
                recipe.rating > 0 ? 'text-green-600' :
                recipe.rating < 0 ? 'text-red-600' : 'text-gray-400'
              }`}>
                {recipe.rating > 0 ? '+' : ''}{recipe.rating}
              </span>
              <button
                onClick={() => adjustRating(id, -1)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-red-600 transition-colors"
              >
                <ThumbDownIcon className="w-5 h-5" />
              </button>
            </div>
            {recipe.times_made > 0 && (
              <span className="text-sm text-gray-500">
                Made {recipe.times_made} time{recipe.times_made !== 1 ? 's' : ''}
                {recipe.last_made && (
                  <> • Last: {new Date(recipe.last_made).toLocaleDateString()}</>
                )}
              </span>
            )}
          </div>

          {/* Tags */}
          {recipe.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {recipe.tags.map(tag => (
                <span
                  key={tag}
                  className="bg-primary-50 text-primary-700 px-2 py-1 rounded-full text-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Ingredients */}
          {recipe.ingredients?.length > 0 && (
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Ingredients</h2>
              <ul className="space-y-2">
                {recipe.ingredients.map((ing, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary-500 rounded-full mt-2 flex-shrink-0"></span>
                    <span>{typeof ing === 'string' ? ing : ing.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Instructions */}
          {recipe.instructions && (
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Instructions</h2>
              <div className="prose prose-sm max-w-none text-gray-600 whitespace-pre-wrap">
                {recipe.instructions}
              </div>
            </div>
          )}

          {/* Source */}
          {recipe.source_url && (
            <div className="mb-6">
              <a
                href={recipe.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:text-primary-700 text-sm"
              >
                View original source →
              </a>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3 pt-6 border-t border-gray-200">
            <button
              onClick={handleMarkAsMade}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <CheckIcon className="w-4 h-4" />
              Mark as Made
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50 transition-colors"
            >
              <TrashIcon className="w-4 h-4" />
              {deleting ? 'Deleting...' : 'Delete Recipe'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function HeartIcon({ className, filled }) {
  return (
    <svg className={className} fill={filled ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  )
}

function EditIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  )
}

function ClockIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ThumbUpIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
    </svg>
  )
}

function ThumbDownIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
    </svg>
  )
}

function CheckIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  )
}

function TrashIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  )
}
