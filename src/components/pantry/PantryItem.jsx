import { QUANTITY_LEVELS } from '../../lib/constants'

const LEVEL_STYLES = {
  plenty: 'bg-green-100 text-green-700 border-green-200',
  some: 'bg-blue-100 text-blue-700 border-blue-200',
  low: 'bg-orange-100 text-orange-700 border-orange-200',
  out: 'bg-red-100 text-red-700 border-red-200'
}

const LEVEL_LABELS = {
  plenty: 'Plenty',
  some: 'Some',
  low: 'Low',
  out: 'Out'
}

export default function PantryItem({
  item,
  onSetQuantityLevel,
  onToggleStaple,
  onDelete,
  compact = false
}) {
  if (compact) {
    return (
      <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
            item.quantity_level === 'plenty' ? 'bg-green-500' :
            item.quantity_level === 'some' ? 'bg-blue-500' :
            item.quantity_level === 'low' ? 'bg-orange-500' : 'bg-red-500'
          }`}></span>
          <span className="text-sm truncate">{item.name}</span>
          {item.is_staple && (
            <span className="text-xs text-amber-600">★</span>
          )}
        </div>
        <select
          value={item.quantity_level}
          onChange={(e) => onSetQuantityLevel(item.id, e.target.value)}
          className="text-xs border-0 bg-transparent focus:ring-0 py-0"
        >
          {Object.entries(LEVEL_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-gray-900 truncate">{item.name}</h3>
            {item.is_staple && (
              <span className="text-amber-500 text-sm" title="Staple item">★</span>
            )}
          </div>
          {item.notes && (
            <p className="text-sm text-gray-500 mt-0.5">{item.notes}</p>
          )}
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => onToggleStaple(item.id)}
            className={`p-1.5 rounded-lg transition-colors ${
              item.is_staple
                ? 'text-amber-500 hover:bg-amber-50'
                : 'text-gray-400 hover:bg-gray-100'
            }`}
            title={item.is_staple ? 'Remove from staples' : 'Mark as staple'}
          >
            <StarIcon className="w-4 h-4" filled={item.is_staple} />
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
            title="Delete item"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {Object.entries(LEVEL_LABELS).map(([value, label]) => (
          <button
            key={value}
            onClick={() => onSetQuantityLevel(item.id, value)}
            className={`px-3 py-1 text-sm rounded-full border transition-colors ${
              item.quantity_level === value
                ? LEVEL_STYLES[value]
                : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

function StarIcon({ className, filled }) {
  return (
    <svg className={className} fill={filled ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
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
