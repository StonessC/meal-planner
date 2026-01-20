import { Link } from 'react-router-dom'

export default function RecipeCard({ recipe, onToggleFavorite, onAdjustRating, compact = false }) {
  const totalTime = recipe.total_time || (recipe.prep_time || 0) + (recipe.cook_time || 0)

  if (compact) {
    return (
      <Link
        to={`/recipes/${recipe.id}`}
        className="block bg-white rounded-lg border border-gray-200 p-3 hover:border-primary-300 transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-medium text-gray-900 truncate">{recipe.name}</h3>
            <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
              {totalTime > 0 && <span>{totalTime} min</span>}
              {recipe.cuisine && <span>{recipe.cuisine}</span>}
            </div>
          </div>
          {recipe.is_favorite && (
            <span className="text-red-500 flex-shrink-0">♥</span>
          )}
        </div>
      </Link>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      <Link to={`/recipes/${recipe.id}`} className="block">
        {recipe.image_url ? (
          <img
            src={recipe.image_url}
            alt={recipe.name}
            className="w-full h-40 object-cover"
          />
        ) : (
          <div className="w-full h-40 bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
            <span className="text-4xl">🍽️</span>
          </div>
        )}
      </Link>

      <div className="p-4">
        <Link to={`/recipes/${recipe.id}`}>
          <h3 className="font-semibold text-gray-900 hover:text-primary-600 transition-colors">
            {recipe.name}
          </h3>
        </Link>

        {recipe.description && (
          <p className="text-sm text-gray-500 mt-1 line-clamp-2">
            {recipe.description}
          </p>
        )}

        <div className="flex items-center gap-3 mt-3 text-sm text-gray-500">
          {totalTime > 0 && (
            <span className="flex items-center gap-1">
              <ClockIcon className="w-4 h-4" />
              {totalTime} min
            </span>
          )}
          {recipe.cuisine && (
            <span className="bg-gray-100 px-2 py-0.5 rounded text-xs">
              {recipe.cuisine}
            </span>
          )}
          {recipe.protein_type && (
            <span className="bg-gray-100 px-2 py-0.5 rounded text-xs">
              {recipe.protein_type}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.preventDefault()
                onAdjustRating?.(recipe.id, 1)
              }}
              className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-green-600 transition-colors"
              title="Upvote"
            >
              <ThumbUpIcon className="w-5 h-5" />
            </button>
            <span className={`text-sm font-medium ${
              recipe.rating > 0 ? 'text-green-600' :
              recipe.rating < 0 ? 'text-red-600' : 'text-gray-400'
            }`}>
              {recipe.rating > 0 ? '+' : ''}{recipe.rating}
            </span>
            <button
              onClick={(e) => {
                e.preventDefault()
                onAdjustRating?.(recipe.id, -1)
              }}
              className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-red-600 transition-colors"
              title="Downvote"
            >
              <ThumbDownIcon className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={(e) => {
              e.preventDefault()
              onToggleFavorite?.(recipe.id)
            }}
            className={`p-1.5 rounded-full transition-colors ${
              recipe.is_favorite
                ? 'text-red-500 hover:bg-red-50'
                : 'text-gray-400 hover:bg-gray-100 hover:text-red-500'
            }`}
            title={recipe.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <HeartIcon className="w-5 h-5" filled={recipe.is_favorite} />
          </button>
        </div>
      </div>
    </div>
  )
}

function ClockIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function HeartIcon({ className, filled }) {
  return (
    <svg className={className} fill={filled ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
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
