import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export function useRecipes() {
  const { household } = useAuth()
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchRecipes = useCallback(async () => {
    if (!household?.id) return

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('recipes')
        .select('*')
        .eq('household_id', household.id)
        .order('name')

      if (error) throw error
      setRecipes(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [household?.id])

  useEffect(() => {
    fetchRecipes()
  }, [fetchRecipes])

  async function createRecipe(recipe) {
    if (!household?.id) return { error: new Error('No household') }

    const { data, error } = await supabase
      .from('recipes')
      .insert({ ...recipe, household_id: household.id })
      .select()
      .single()

    if (!error) {
      setRecipes(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
    }
    return { data, error }
  }

  async function updateRecipe(id, updates) {
    const { data, error } = await supabase
      .from('recipes')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (!error) {
      setRecipes(prev => prev.map(r => r.id === id ? data : r))
    }
    return { data, error }
  }

  async function deleteRecipe(id) {
    const { error } = await supabase
      .from('recipes')
      .delete()
      .eq('id', id)

    if (!error) {
      setRecipes(prev => prev.filter(r => r.id !== id))
    }
    return { error }
  }

  async function toggleFavorite(id) {
    const recipe = recipes.find(r => r.id === id)
    if (!recipe) return { error: new Error('Recipe not found') }
    return updateRecipe(id, { is_favorite: !recipe.is_favorite })
  }

  async function adjustRating(id, delta) {
    const recipe = recipes.find(r => r.id === id)
    if (!recipe) return { error: new Error('Recipe not found') }
    return updateRecipe(id, { rating: recipe.rating + delta })
  }

  async function markAsMade(id) {
    const recipe = recipes.find(r => r.id === id)
    if (!recipe) return { error: new Error('Recipe not found') }
    return updateRecipe(id, {
      last_made: new Date().toISOString(),
      times_made: (recipe.times_made || 0) + 1
    })
  }

  return {
    recipes,
    loading,
    error,
    refresh: fetchRecipes,
    createRecipe,
    updateRecipe,
    deleteRecipe,
    toggleFavorite,
    adjustRating,
    markAsMade
  }
}
