import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useRecipes } from '../hooks/useRecipes'
import { usePantry } from '../hooks/usePantry'
import { useMealPlan } from '../hooks/useMealPlan'

export default function HomePage() {
  const { household } = useAuth()
  const { recipes } = useRecipes()
  const { lowStaples } = usePantry()
  const { selections, mealPlan } = useMealPlan()

  const upcomingMeals = selections.filter(s => !s.is_cooked)
  const favoriteCount = recipes.filter(r => r.is_favorite).length

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 md:ml-48">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Welcome back!
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {/* This Week's Plan */}
        <Link
          to="/plan"
          className="bg-white rounded-xl border border-gray-200 p-5 hover:border-primary-300 transition-colors"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <CalendarIcon className="w-5 h-5 text-primary-600" />
            </div>
            <h2 className="font-semibold text-gray-900">This Week's Plan</h2>
          </div>
          {upcomingMeals.length > 0 ? (
            <p className="text-sm text-gray-600">
              {upcomingMeals.length} meal{upcomingMeals.length !== 1 ? 's' : ''} planned
            </p>
          ) : (
            <p className="text-sm text-gray-500">No meals planned yet</p>
          )}
        </Link>

        {/* Recipe Library */}
        <Link
          to="/recipes"
          className="bg-white rounded-xl border border-gray-200 p-5 hover:border-primary-300 transition-colors"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <BookIcon className="w-5 h-5 text-amber-600" />
            </div>
            <h2 className="font-semibold text-gray-900">Recipe Library</h2>
          </div>
          <p className="text-sm text-gray-600">
            {recipes.length} recipe{recipes.length !== 1 ? 's' : ''}
            {favoriteCount > 0 && ` • ${favoriteCount} favorite${favoriteCount !== 1 ? 's' : ''}`}
          </p>
        </Link>

        {/* Pantry */}
        <Link
          to="/pantry"
          className="bg-white rounded-xl border border-gray-200 p-5 hover:border-primary-300 transition-colors"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <BoxIcon className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="font-semibold text-gray-900">Pantry</h2>
          </div>
          {lowStaples.length > 0 ? (
            <p className="text-sm text-orange-600">
              {lowStaples.length} staple{lowStaples.length !== 1 ? 's' : ''} running low
            </p>
          ) : (
            <p className="text-sm text-gray-500">Pantry stocked</p>
          )}
        </Link>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/plan"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <SparklesIcon className="w-4 h-4" />
            Generate Meal Plan
          </Link>
          <Link
            to="/recipes"
            state={{ openForm: true }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            Add Recipe
          </Link>
          <Link
            to="/shopping"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <CartIcon className="w-4 h-4" />
            Shopping List
          </Link>
        </div>
      </div>

      {/* Upcoming Meals */}
      {upcomingMeals.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Meals</h2>
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {upcomingMeals.slice(0, 5).map(selection => (
              <div key={selection.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">
                    {selection.recipes?.name || 'AI Suggestion'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][selection.day_of_week]}
                  </p>
                </div>
                <Link
                  to={selection.recipe_id ? `/recipes/${selection.recipe_id}` : '/ai-queue'}
                  className="text-primary-600 hover:text-primary-700 text-sm"
                >
                  View
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Low Staples Alert */}
      {lowStaples.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <h3 className="font-semibold text-orange-800 mb-2">Low Staples</h3>
          <div className="flex flex-wrap gap-2">
            {lowStaples.map(item => (
              <span
                key={item.id}
                className={`px-2 py-1 rounded-full text-sm ${
                  item.quantity_level === 'out'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-orange-100 text-orange-700'
                }`}
              >
                {item.name}
              </span>
            ))}
          </div>
          <Link
            to="/pantry"
            className="inline-block mt-3 text-sm text-orange-600 hover:text-orange-700"
          >
            Manage pantry →
          </Link>
        </div>
      )}

      {/* Household Info */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <p className="text-sm text-gray-500">
          Household: {household?.name}
          {household?.invite_code && (
            <span className="ml-2">
              • Invite code: <code className="bg-gray-100 px-1 rounded">{household.invite_code}</code>
            </span>
          )}
        </p>
      </div>
    </div>
  )
}

function CalendarIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  )
}

function BookIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  )
}

function BoxIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  )
}

function SparklesIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  )
}

function PlusIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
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
