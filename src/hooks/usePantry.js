import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { PANTRY_CATEGORIES } from '../lib/constants'

export function usePantry() {
  const { household } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchItems = useCallback(async () => {
    if (!household?.id) return

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('pantry_items')
        .select('*')
        .eq('household_id', household.id)
        .order('category')
        .order('name')

      if (error) throw error
      setItems(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [household?.id])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  async function addItem(item) {
    if (!household?.id) return { error: new Error('No household') }

    const { data, error } = await supabase
      .from('pantry_items')
      .insert({ ...item, household_id: household.id })
      .select()
      .single()

    if (!error) {
      setItems(prev => [...prev, data])
    }
    return { data, error }
  }

  async function updateItem(id, updates) {
    const { data, error } = await supabase
      .from('pantry_items')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (!error) {
      setItems(prev => prev.map(i => i.id === id ? data : i))
    }
    return { data, error }
  }

  async function deleteItem(id) {
    const { error } = await supabase
      .from('pantry_items')
      .delete()
      .eq('id', id)

    if (!error) {
      setItems(prev => prev.filter(i => i.id !== id))
    }
    return { error }
  }

  async function setQuantityLevel(id, level) {
    return updateItem(id, { quantity_level: level })
  }

  async function toggleStaple(id) {
    const item = items.find(i => i.id === id)
    if (!item) return { error: new Error('Item not found') }
    return updateItem(id, { is_staple: !item.is_staple })
  }

  // Group items by category
  const itemsByCategory = items.reduce((acc, item) => {
    const cat = item.category || 'other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {})

  // Get staples that are low or out
  const lowStaples = items.filter(i =>
    i.is_staple && (i.quantity_level === 'low' || i.quantity_level === 'out')
  )

  // Get items in stock (plenty or some)
  const inStockItems = items.filter(i =>
    i.quantity_level === 'plenty' || i.quantity_level === 'some'
  )

  return {
    items,
    itemsByCategory,
    lowStaples,
    inStockItems,
    loading,
    error,
    refresh: fetchItems,
    addItem,
    updateItem,
    deleteItem,
    setQuantityLevel,
    toggleStaple
  }
}
