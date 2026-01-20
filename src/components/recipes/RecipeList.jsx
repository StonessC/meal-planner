import { useState, useMemo } from 'react'
import RecipeCard from './RecipeCard'
import { CUISINE_TYPES, PROTEIN_TYPES } from '../../lib/constants'

export default function RecipeList({
  recipes,
  onToggleFavorite,
  onAdjustRating,
  loading = false
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [cuisineFilter, setCuisineFilter] = useState('')
  const [proteinFilter, setProteinFilter] = useState('')
  const [timeFilter, setTimeFilter] = useState('')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)

  const filteredRecipes = useMemo(() => {
    return recipes.filter(recipe => {
      // Search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const nameMatch = recipe.name.toLowerCase().includes(query)
        const descMatch = recipe.description?.toLowerCase().includes(query)
        const tagMatch = recipe.tags?.some(t => t.toLowerCase().includes(query))
        if (!nameMatch && !descMatch && !tagMatch) return false
      }

      // Cuisine filter
      if (cuisineFilter && recipe.cuisine !== cuisineFilter) return false

      // Protein filter
      if (proteinFilter && recipe.protein_type !== proteinFilter) return false

      // Time filter
      if (timeFilter) {
        const totalTime = recipe.total_time || (recipe.prep_time || 0) + (recipe.cook_time || 0)
        if (timeFilter === 'quick' && totalTime > 30) return false
        if (timeFilter === 'medium' && (totalTime <= 30 || totalTime > 60)) return false
        if (timeFilter === 'long' && totalTime <= 60) return false
      }

      // Favorites only
      if (showFavoritesOnly && !recipe.is_favorite) return false

      return true
    })
  }, [recipes, searchQuery, cuisineFilter, proteinFilter, timeFilter, showFavoritesOnly])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div>
      {/* Filters */}
      <div className="space-y-3 mb-6">
        <div className="relative">
          <input
            type="text"
            placeholder="Search recipes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          />
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={cuisineFilter}
            onChange={(e) => setCuisineFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          >
            <option value="">All cuisines</option>
            {CUISINE_TYPES.map(cuisine => (
              <option key={cuisine} value={cuisine}>{cuisine}</option>
            ))}
          </select>

          <select
            value={proteinFilter}
            onChange={(e) => setProteinFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          >
            <option value="">All proteins</option>
            {PROTEIN_TYPES.map(protein => (
              <option key={protein} value={protein}>{protein}</option>
            ))}
          </select>

          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          >
            <option value="">Any time</option>
            <option value="quick">Quick (&lt;30 min)</option>
            <option value="medium">Medium (30-60 min)</option>
            <option value="long">Long (&gt;60 min)</option>
          </select>

          <button
            onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
              showFavoritesOnly
                ? 'bg-red-50 border-red-200 text-red-600'
                : 'border-gray-300 text-gray-600 hover:bg-gray-50'
            }`}
          >
            ♥ Favorites
          </button>
        </div>
      </div>

      {/* Results count */}
      <p className="text-sm text-gray-500 mb-4">
        {filteredRecipes.length} recipe{filteredRecipes.length !== 1 ? 's' : ''}
        {filteredRecipes.length !== recipes.length && ` (of ${recipes.length})`}
      </p>

      {/* Recipe grid */}
      {filteredRecipes.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecipes.map(recipe => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onToggleFavorite={onToggleFavorite}
              onAdjustRating={onAdjustRating}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500">
          <p>No recipes found</p>
          {(searchQuery || cuisineFilter || proteinFilter || timeFilter || showFavoritesOnly) && (
            <button
              onClick={() => {
                setSearchQuery('')
                setCuisineFilter('')
                setProteinFilter('')
                setTimeFilter('')
                setShowFavoritesOnly(false)
              }}
              className="mt-2 text-primary-600 hover:text-primary-700"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function SearchIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  )
}
