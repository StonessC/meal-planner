import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { AI_QUEUE_STATUS } from '../lib/constants'

export function useAIRecipes() {
  const { household } = useAuth()
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [generating, setGenerating] = useState(false)

  const fetchQueue = useCallback(async () => {
    if (!household?.id) return

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('ai_recipe_queue')
        .select('*')
        .eq('household_id', household.id)
        .order('suggested_at', { ascending: false })

      if (error) throw error
      setQueue(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [household?.id])

  useEffect(() => {
    fetchQueue()
  }, [fetchQueue])

  async function generateSuggestions(options = {}) {
    if (!household?.id) return { error: new Error('No household') }

    setGenerating(true)
    try {
      const { data, error } = await supabase.functions.invoke('generate-recipes', {
        body: {
          household_id: household.id,
          ...options
        }
      })

      if (error) throw error

      // Refresh the queue to get new suggestions
      await fetchQueue()
      return { data }
    } catch (err) {
      return { error: err }
    } finally {
      setGenerating(false)
    }
  }

  async function updateStatus(id, status) {
    const updates = { status }
    if (status === AI_QUEUE_STATUS.TRIED) {
      updates.tried_at = new Date().toISOString()
    }
    if (status === AI_QUEUE_STATUS.APPROVED || status === AI_QUEUE_STATUS.REJECTED) {
      updates.decided_at = new Date().toISOString()
    }

    const { data, error } = await supabase
      .from('ai_recipe_queue')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (!error) {
      setQueue(prev => prev.map(r => r.id === id ? data : r))
    }
    return { data, error }
  }

  async function submitFeedback(id, feedback, rating) {
    const { data, error } = await supabase
      .from('ai_recipe_queue')
      .update({
        feedback,
        feedback_rating: rating,
        status: AI_QUEUE_STATUS.TRIED,
        tried_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (!error) {
      setQueue(prev => prev.map(r => r.id === id ? data : r))
    }
    return { data, error }
  }

  async function approveToLibrary(id) {
    // Get the AI recipe
    const aiRecipe = queue.find(r => r.id === id)
    if (!aiRecipe) return { error: new Error('Recipe not found') }

    // Create a new recipe in the library
    const { data: newRecipe, error: createError } = await supabase
      .from('recipes')
      .insert({
        household_id: household.id,
        name: aiRecipe.name,
        description: aiRecipe.description,
        ingredients: aiRecipe.ingredients,
        instructions: aiRecipe.instructions,
        prep_time: aiRecipe.prep_time,
        cook_time: aiRecipe.cook_time,
        servings: aiRecipe.servings,
        cuisine: aiRecipe.cuisine,
        protein_type: aiRecipe.protein_type,
        tags: aiRecipe.tags
      })
      .select()
      .single()

    if (createError) return { error: createError }

    // Update AI recipe status
    await updateStatus(id, AI_QUEUE_STATUS.APPROVED)

    return { data: newRecipe }
  }

  async function rejectRecipe(id) {
    return updateStatus(id, AI_QUEUE_STATUS.REJECTED)
  }

  async function deleteFromQueue(id) {
    const { error } = await supabase
      .from('ai_recipe_queue')
      .delete()
      .eq('id', id)

    if (!error) {
      setQueue(prev => prev.filter(r => r.id !== id))
    }
    return { error }
  }

  // Filter helpers
  const pendingRecipes = queue.filter(r => r.status === AI_QUEUE_STATUS.PENDING)
  const tryThisWeekRecipes = queue.filter(r => r.status === AI_QUEUE_STATUS.TRY_THIS_WEEK)
  const triedRecipes = queue.filter(r => r.status === AI_QUEUE_STATUS.TRIED)
  const approvedRecipes = queue.filter(r => r.status === AI_QUEUE_STATUS.APPROVED)

  return {
    queue,
    pendingRecipes,
    tryThisWeekRecipes,
    triedRecipes,
    approvedRecipes,
    loading,
    error,
    generating,
    refresh: fetchQueue,
    generateSuggestions,
    updateStatus,
    submitFeedback,
    approveToLibrary,
    rejectRecipe,
    deleteFromQueue
  }
}
