import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

const DEFAULT_PREFERENCES = {
  favorite_ingredients: [],
  disliked_ingredients: [],
  cuisine_weights: {},
  dietary_restrictions: [],
  default_servings: 4,
  exhausted_mode_threshold: 20
}

export function usePreferences() {
  const { household } = useAuth()
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchPreferences = useCallback(async () => {
    if (!household?.id) return

    try {
      setLoading(true)

      let { data, error: fetchError } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('household_id', household.id)
        .single()

      if (fetchError && fetchError.code === 'PGRST116') {
        // No preferences exist, create defaults
        const { data: newPrefs, error: createError } = await supabase
          .from('user_preferences')
          .insert({ household_id: household.id, ...DEFAULT_PREFERENCES })
          .select()
          .single()

        if (createError) throw createError
        data = newPrefs
      } else if (fetchError) {
        throw fetchError
      }

      setPreferences(data || DEFAULT_PREFERENCES)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [household?.id])

  useEffect(() => {
    fetchPreferences()
  }, [fetchPreferences])

  async function updatePreferences(updates) {
    if (!household?.id) return { error: new Error('No household') }

    const { data, error } = await supabase
      .from('user_preferences')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('household_id', household.id)
      .select()
      .single()

    if (!error) {
      setPreferences(data)
    }
    return { data, error }
  }

  async function addFavoriteIngredient(ingredient) {
    const current = preferences.favorite_ingredients || []
    if (current.includes(ingredient)) return { data: preferences }
    return updatePreferences({
      favorite_ingredients: [...current, ingredient]
    })
  }

  async function removeFavoriteIngredient(ingredient) {
    const current = preferences.favorite_ingredients || []
    return updatePreferences({
      favorite_ingredients: current.filter(i => i !== ingredient)
    })
  }

  async function addDislikedIngredient(ingredient) {
    const current = preferences.disliked_ingredients || []
    if (current.includes(ingredient)) return { data: preferences }
    return updatePreferences({
      disliked_ingredients: [...current, ingredient]
    })
  }

  async function removeDislikedIngredient(ingredient) {
    const current = preferences.disliked_ingredients || []
    return updatePreferences({
      disliked_ingredients: current.filter(i => i !== ingredient)
    })
  }

  async function setCuisineWeight(cuisine, weight) {
    const current = preferences.cuisine_weights || {}
    return updatePreferences({
      cuisine_weights: { ...current, [cuisine]: weight }
    })
  }

  return {
    preferences,
    loading,
    error,
    refresh: fetchPreferences,
    updatePreferences,
    addFavoriteIngredient,
    removeFavoriteIngredient,
    addDislikedIngredient,
    removeDislikedIngredient,
    setCuisineWeight
  }
}
