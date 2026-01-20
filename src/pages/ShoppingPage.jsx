import { useState, useEffect } from 'react'
import { useRecipes } from '../hooks/useRecipes'
import { usePantry } from '../hooks/usePantry'
import { useMealPlan } from '../hooks/useMealPlan'
import { useShoppingList } from '../hooks/useShoppingList'
import { generateShoppingList, CATEGORY_LABELS } from '../services/shoppingListGenerator'

export default function ShoppingPage() {
  const { recipes } = useRecipes()
  const { items: pantryItems, setQuantityLevel } = usePantry()
  const { mealPlan, selections } = useMealPlan()
  const {
    items: shoppingItems,
    itemsByCategory,
    totalCount,
    purchasedCount,
    remainingCount,
    addItem,
    togglePurchased,
    deleteItem,
    clearPurchased,
    clearAll
  } = useShoppingList(mealPlan?.id)

  const [showAddForm, setShowAddForm] = useState(false)
  const [newItemName, setNewItemName] = useState('')
  const [generating, setGenerating] = useState(false)

  async function handleGenerateList() {
    setGenerating(true)

    // Get selected recipes from meal plan
    const selectedRecipes = selections
      .filter(s => s.recipe_id)
      .map(s => recipes.find(r => r.id === s.recipe_id))
      .filter(Boolean)

    if (selectedRecipes.length === 0) {
      setGenerating(false)
      return
    }

    // Generate shopping list
    const newItems = generateShoppingList(selectedRecipes, pantryItems)

    // Clear existing and add new items
    await clearAll()

    for (const item of newItems) {
      await addItem({
        ...item,
        meal_plan_id: mealPlan?.id
      })
    }

    setGenerating(false)
  }

  async function handleAddItem(e) {
    e.preventDefault()
    if (!newItemName.trim()) return

    await addItem({
      ingredient_name: newItemName.trim(),
      category: 'other',
      meal_plan_id: mealPlan?.id
    })

    setNewItemName('')
    setShowAddForm(false)
  }

  async function handleTogglePurchased(id) {
    const item = shoppingItems.find(i => i.id === id)
    await togglePurchased(id)

    // Optionally update pantry when marking as purchased
    if (item && !item.is_purchased) {
      // Find matching pantry item and set to "some"
      const pantryItem = pantryItems.find(p =>
        p.name.toLowerCase().includes(item.ingredient_name.toLowerCase()) ||
        item.ingredient_name.toLowerCase().includes(p.name.toLowerCase())
      )
      if (pantryItem && (pantryItem.quantity_level === 'low' || pantryItem.quantity_level === 'out')) {
        await setQuantityLevel(pantryItem.id, 'some')
      }
    }
  }

  const categories = Object.keys(itemsByCategory).sort((a, b) => {
    const order = ['protein', 'produce', 'dairy', 'pantry', 'frozen', 'spice', 'other']
    return order.indexOf(a) - order.indexOf(b)
  })

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Shopping List</h1>
          {totalCount > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              {remainingCount} of {totalCount} items remaining
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerateList}
            disabled={generating || selections.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {generating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Generating...
              </>
            ) : (
              <>
                <RefreshIcon className="w-4 h-4" />
                Generate from Plan
              </>
            )}
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            className="p-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            title="Add item"
          >
            <PlusIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      {totalCount > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              {purchasedCount} purchased
            </span>
            {purchasedCount > 0 && (
              <button
                onClick={clearPurchased}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Clear purchased
              </button>
            )}
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 transition-all"
              style={{ width: `${(purchasedCount / totalCount) * 100}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Add item form */}
      {showAddForm && (
        <form
          onSubmit={handleAddItem}
          className="bg-white rounded-xl border border-gray-200 p-4 mb-6"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="Add item..."
              autoFocus
              className="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            />
            <button
              type="submit"
              disabled={!newItemName.trim()}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false)
                setNewItemName('')
              }}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Shopping list */}
      {totalCount > 0 ? (
        <div className="space-y-6">
          {categories.map(category => {
            const items = itemsByCategory[category]
            if (!items?.length) return null

            return (
              <div key={category}>
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  {CATEGORY_LABELS[category] || category}
                </h2>
                <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
                  {items.map(item => (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 p-3 ${
                        item.is_purchased ? 'bg-gray-50' : ''
                      }`}
                    >
                      <button
                        onClick={() => handleTogglePurchased(item.id)}
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                          item.is_purchased
                            ? 'border-green-500 bg-green-500'
                            : 'border-gray-300 hover:border-primary-500'
                        }`}
                      >
                        {item.is_purchased && (
                          <CheckIcon className="w-4 h-4 text-white" />
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <span className={`${
                          item.is_purchased
                            ? 'text-gray-400 line-through'
                            : 'text-gray-900'
                        }`}>
                          {item.quantity && `${item.quantity} `}
                          {item.unit && `${item.unit} `}
                          {item.ingredient_name}
                        </span>
                      </div>
                      <button
                        onClick={() => deleteItem(item.id)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <XIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500">
          <CartIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>Your shopping list is empty</p>
          {selections.length > 0 ? (
            <button
              onClick={handleGenerateList}
              className="mt-4 text-primary-600 hover:text-primary-700"
            >
              Generate from meal plan
            </button>
          ) : (
            <p className="text-sm mt-2">
              Plan some meals first to generate a shopping list
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function RefreshIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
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
