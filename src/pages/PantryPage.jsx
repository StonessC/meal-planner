import { useState } from 'react'
import { usePantry } from '../hooks/usePantry'
import PantryList from '../components/pantry/PantryList'
import { PANTRY_CATEGORIES } from '../lib/constants'

const CATEGORY_OPTIONS = [
  { value: 'protein', label: 'Protein' },
  { value: 'produce', label: 'Produce' },
  { value: 'dairy', label: 'Dairy & Eggs' },
  { value: 'pantry', label: 'Pantry Staples' },
  { value: 'frozen', label: 'Frozen' },
  { value: 'spice', label: 'Spices' }
]

export default function PantryPage() {
  const {
    items,
    itemsByCategory,
    lowStaples,
    loading,
    addItem,
    setQuantityLevel,
    toggleStaple,
    deleteItem
  } = usePantry()

  const [showForm, setShowForm] = useState(false)
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'pantry',
    quantity_level: 'some',
    is_staple: false
  })
  const [submitting, setSubmitting] = useState(false)

  async function handleAdd(e) {
    e.preventDefault()
    if (!newItem.name.trim()) return

    setSubmitting(true)
    const { error } = await addItem(newItem)
    setSubmitting(false)

    if (!error) {
      setNewItem({
        name: '',
        category: 'pantry',
        quantity_level: 'some',
        is_staple: false
      })
      setShowForm(false)
    }
  }

  async function handleDelete(id) {
    if (confirm('Remove this item from your pantry?')) {
      await deleteItem(id)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:ml-48">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pantry</h1>
          <p className="text-sm text-gray-500 mt-1">
            {items.length} item{items.length !== 1 ? 's' : ''} tracked
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          Add Item
        </button>
      </div>

      {/* Low Staples Alert */}
      {lowStaples.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-orange-800 mb-2">
            Staples Running Low
          </h3>
          <div className="flex flex-wrap gap-2">
            {lowStaples.map(item => (
              <span
                key={item.id}
                className={`px-3 py-1 rounded-full text-sm ${
                  item.quantity_level === 'out'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-orange-100 text-orange-700'
                }`}
              >
                {item.name}
                {item.quantity_level === 'out' && ' (Out!)'}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Add Item Form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Add Pantry Item</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Item Name *
              </label>
              <input
                type="text"
                id="name"
                value={newItem.name}
                onChange={(e) => setNewItem(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Chicken breast"
                required
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <select
                  id="category"
                  value={newItem.category}
                  onChange={(e) => setNewItem(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                >
                  {CATEGORY_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity Level
                </label>
                <select
                  id="quantity"
                  value={newItem.quantity_level}
                  onChange={(e) => setNewItem(prev => ({ ...prev, quantity_level: e.target.value }))}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                >
                  <option value="plenty">Plenty</option>
                  <option value="some">Some</option>
                  <option value="low">Low</option>
                  <option value="out">Out</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newItem.is_staple}
                onChange={(e) => setNewItem(prev => ({ ...prev, is_staple: e.target.checked }))}
                className="w-4 h-4 text-primary-600 rounded border-gray-300 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">
                This is a staple item (alert when low)
              </span>
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !newItem.name.trim()}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? 'Adding...' : 'Add Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pantry List */}
      <PantryList
        itemsByCategory={itemsByCategory}
        onSetQuantityLevel={setQuantityLevel}
        onToggleStaple={toggleStaple}
        onDelete={handleDelete}
        loading={loading}
      />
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
