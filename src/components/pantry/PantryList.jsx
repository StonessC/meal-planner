import { useState } from 'react'
import PantryItem from './PantryItem'
import { PANTRY_CATEGORIES } from '../../lib/constants'

const CATEGORY_LABELS = {
  protein: 'Protein',
  produce: 'Produce',
  dairy: 'Dairy & Eggs',
  pantry: 'Pantry Staples',
  frozen: 'Frozen',
  spice: 'Spices & Seasonings'
}

const CATEGORY_ICONS = {
  protein: '🥩',
  produce: '🥬',
  dairy: '🥛',
  pantry: '🥫',
  frozen: '🧊',
  spice: '🧂'
}

export default function PantryList({
  itemsByCategory,
  onSetQuantityLevel,
  onToggleStaple,
  onDelete,
  loading = false
}) {
  const [expandedCategories, setExpandedCategories] = useState(
    Object.keys(CATEGORY_LABELS)
  )

  function toggleCategory(category) {
    setExpandedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const categories = Object.keys(CATEGORY_LABELS)
  const hasItems = categories.some(cat => itemsByCategory[cat]?.length > 0)

  if (!hasItems) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>No items in your pantry yet</p>
        <p className="text-sm mt-1">Add items to start tracking your inventory</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {categories.map(category => {
        const items = itemsByCategory[category] || []
        if (items.length === 0) return null

        const isExpanded = expandedCategories.includes(category)
        const lowCount = items.filter(i =>
          i.quantity_level === 'low' || i.quantity_level === 'out'
        ).length

        return (
          <div key={category} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <button
              onClick={() => toggleCategory(category)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{CATEGORY_ICONS[category]}</span>
                <span className="font-medium text-gray-900">{CATEGORY_LABELS[category]}</span>
                <span className="text-sm text-gray-500">({items.length})</span>
                {lowCount > 0 && (
                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                    {lowCount} low
                  </span>
                )}
              </div>
              <ChevronIcon
                className={`w-5 h-5 text-gray-400 transition-transform ${
                  isExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isExpanded && (
              <div className="px-4 pb-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {items.map(item => (
                  <PantryItem
                    key={item.id}
                    item={item}
                    onSetQuantityLevel={onSetQuantityLevel}
                    onToggleStaple={onToggleStaple}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function ChevronIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  )
}
