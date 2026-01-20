import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useRecipes } from '../hooks/useRecipes'
import { usePantry } from '../hooks/usePantry'
import { useMealPlan } from '../hooks/useMealPlan'
import { usePreferences } from '../hooks/usePreferences'
import { generateMealOptions } from '../services/mealPlanGenerator'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function PlanPage() {
  const { recipes } = useRecipes()
  const { items: pantryItems } = usePantry()
  const { preferences } = usePreferences()
  const {
    mealPlan,
    selections,
    selectionsByDay,
    addSelection,
    removeSelection,
    markCooked,
    saveGeneratedOptions,
    weekOf
  } = useMealPlan()

  const [showGenerator, setShowGenerator] = useState(false)
  const [generatedOptions, setGeneratedOptions] = useState([])
  const [exhaustedMode, setExhaustedMode] = useState(false)
  const [selectedRecipes, setSelectedRecipes] = useState(new Set())

  function handleGenerate() {
    const options = generateMealOptions(recipes, {
      pantryItems,
      preferences,
      recentRecipes: [],
      adjacentProteins: []
    }, {
      count: 10,
      exhaustedMode,
      exhaustedThreshold: preferences.exhausted_mode_threshold || 20
    })

    setGeneratedOptions(options)
    setSelectedRecipes(new Set())
    setShowGenerator(true)
  }

  function toggleRecipeSelection(recipeId) {
    setSelectedRecipes(prev => {
      const next = new Set(prev)
      if (next.has(recipeId)) {
        next.delete(recipeId)
      } else {
        next.add(recipeId)
      }
      return next
    })
  }

  async function handleConfirmSelections() {
    // Add selected recipes to meal plan
    const selected = Array.from(selectedRecipes)
    for (let i = 0; i < selected.length; i++) {
      const dayOfWeek = (i + 1) % 7 // Start with Monday
      await addSelection(selected[i], dayOfWeek)
    }

    // Save generated options to meal plan
    await saveGeneratedOptions(generatedOptions.map(r => r.id))

    setShowGenerator(false)
    setGeneratedOptions([])
    setSelectedRecipes(new Set())
  }

  async function handleRemoveSelection(selectionId) {
    await removeSelection(selectionId)
  }

  async function handleMarkCooked(selectionId) {
    await markCooked(selectionId, true)
  }

  // Format week date range
  const weekStart = new Date(weekOf)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)
  const weekLabel = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

  if (showGenerator) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Generate Meal Plan</h1>
            <p className="text-sm text-gray-500 mt-1">
              Select 4-5 meals for the week
            </p>
          </div>
          <button
            onClick={() => setShowGenerator(false)}
            className="text-gray-500 hover:text-gray-700"
          >
            Cancel
          </button>
        </div>

        {/* Selected count */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-900">
              {selectedRecipes.size} of 5 meals selected
            </span>
            {selectedRecipes.size >= 4 && (
              <button
                onClick={handleConfirmSelections}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                Confirm Selection
              </button>
            )}
          </div>
          <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-500 transition-all"
              style={{ width: `${(selectedRecipes.size / 5) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Generated options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {generatedOptions.map(recipe => {
            const isSelected = selectedRecipes.has(recipe.id)
            const totalTime = recipe.total_time || (recipe.prep_time || 0) + (recipe.cook_time || 0)

            return (
              <button
                key={recipe.id}
                onClick={() => toggleRecipeSelection(recipe.id)}
                className={`text-left p-4 rounded-xl border-2 transition-all ${
                  isSelected
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    isSelected
                      ? 'border-primary-500 bg-primary-500'
                      : 'border-gray-300'
                  }`}>
                    {isSelected && (
                      <CheckIcon className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium text-gray-900">{recipe.name}</h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-gray-500">
                      {totalTime > 0 && <span>{totalTime} min</span>}
                      {recipe.cuisine && <span>• {recipe.cuisine}</span>}
                      {recipe.protein_type && <span>• {recipe.protein_type}</span>}
                    </div>
                    {recipe._reasons?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {recipe._reasons.slice(0, 3).map((reason, i) => (
                          <span
                            key={i}
                            className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {generatedOptions.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p>No recipes available</p>
            <Link to="/recipes" className="text-primary-600 hover:text-primary-700 mt-2 inline-block">
              Add some recipes first
            </Link>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Meal Plan</h1>
          <p className="text-sm text-gray-500 mt-1">{weekLabel}</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={exhaustedMode}
              onChange={(e) => setExhaustedMode(e.target.checked)}
              className="w-4 h-4 text-primary-600 rounded border-gray-300 focus:ring-primary-500"
            />
            <span className="text-gray-600">Exhausted mode</span>
          </label>
          <button
            onClick={handleGenerate}
            disabled={recipes.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <SparklesIcon className="w-4 h-4" />
            Generate
          </button>
        </div>
      </div>

      {/* Week view */}
      <div className="space-y-3">
        {DAYS.map((day, dayIndex) => {
          const daySelections = selectionsByDay[dayIndex] || []

          return (
            <div key={day} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">{day}</h3>
                {daySelections.length === 0 && (
                  <span className="text-sm text-gray-400">No meal planned</span>
                )}
              </div>

              {daySelections.map(selection => {
                const recipe = selection.recipes
                const totalTime = recipe?.total_time || (recipe?.prep_time || 0) + (recipe?.cook_time || 0)

                return (
                  <div
                    key={selection.id}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      selection.is_cooked ? 'bg-green-50' : 'bg-gray-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {selection.is_cooked && (
                          <span className="text-green-500">✓</span>
                        )}
                        <Link
                          to={recipe ? `/recipes/${recipe.id}` : '#'}
                          className="font-medium text-gray-900 hover:text-primary-600 truncate"
                        >
                          {recipe?.name || 'Unknown recipe'}
                        </Link>
                      </div>
                      {recipe && (
                        <div className="flex items-center gap-2 text-sm text-gray-500 mt-0.5">
                          {totalTime > 0 && <span>{totalTime} min</span>}
                          {recipe.protein_type && <span>• {recipe.protein_type}</span>}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!selection.is_cooked && (
                        <button
                          onClick={() => handleMarkCooked(selection.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-green-100 hover:text-green-600 transition-colors"
                          title="Mark as cooked"
                        >
                          <CheckIcon className="w-5 h-5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleRemoveSelection(selection.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:bg-red-100 hover:text-red-600 transition-colors"
                        title="Remove"
                      >
                        <XIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      {/* Quick actions */}
      {selections.length > 0 && (
        <div className="mt-6 flex gap-3">
          <Link
            to="/shopping"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <CartIcon className="w-4 h-4" />
            Generate Shopping List
          </Link>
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

function CheckIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  )
}

function XIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function CartIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  )
}
