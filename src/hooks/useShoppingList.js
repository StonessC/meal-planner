import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export function useShoppingList(mealPlanId = null) {
  const { household } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchItems = useCallback(async () => {
    if (!household?.id) return

    try {
      setLoading(true)

      let query = supabase
        .from('shopping_list_items')
        .select('*')
        .eq('household_id', household.id)
        .order('category')
        .order('ingredient_name')

      if (mealPlanId) {
        query = query.eq('meal_plan_id', mealPlanId)
      }

      const { data, error } = await query

      if (error) throw error
      setItems(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [household?.id, mealPlanId])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  async function addItem(item) {
    if (!household?.id) return { error: new Error('No household') }

    const { data, error } = await supabase
      .from('shopping_list_items')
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
      .from('shopping_list_items')
      .update(updates)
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
      .from('shopping_list_items')
      .delete()
      .eq('id', id)

    if (!error) {
      setItems(prev => prev.filter(i => i.id !== id))
    }
    return { error }
  }

  async function togglePurchased(id) {
    const item = items.find(i => i.id === id)
    if (!item) return { error: new Error('Item not found') }
    return updateItem(id, { is_purchased: !item.is_purchased })
  }

  async function clearPurchased() {
    const purchasedIds = items.filter(i => i.is_purchased).map(i => i.id)
    if (purchasedIds.length === 0) return { error: null }

    const { error } = await supabase
      .from('shopping_list_items')
      .delete()
      .in('id', purchasedIds)

    if (!error) {
      setItems(prev => prev.filter(i => !i.is_purchased))
    }
    return { error }
  }

  async function clearAll() {
    if (!household?.id) return { error: new Error('No household') }

    let query = supabase
      .from('shopping_list_items')
      .delete()
      .eq('household_id', household.id)

    if (mealPlanId) {
      query = query.eq('meal_plan_id', mealPlanId)
    }

    const { error } = await query

    if (!error) {
      setItems([])
    }
    return { error }
  }

  // Group items by category
  const itemsByCategory = items.reduce((acc, item) => {
    const cat = item.category || 'other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {})

  // Counts
  const totalCount = items.length
  const purchasedCount = items.filter(i => i.is_purchased).length
  const remainingCount = totalCount - purchasedCount

  return {
    items,
    itemsByCategory,
    totalCount,
    purchasedCount,
    remainingCount,
    loading,
    error,
    refresh: fetchItems,
    addItem,
    updateItem,
    deleteItem,
    togglePurchased,
    clearPurchased,
    clearAll
  }
}
