import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

// Get Monday of current week
function getWeekStart(date = new Date()) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d.toISOString().split('T')[0]
}

export function useMealPlan(weekOf = null) {
  const { household } = useAuth()
  const [mealPlan, setMealPlan] = useState(null)
  const [selections, setSelections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const targetWeek = weekOf || getWeekStart()

  const fetchMealPlan = useCallback(async () => {
    if (!household?.id) return

    try {
      setLoading(true)

      // Get or create meal plan for the week
      let { data: plan, error: planError } = await supabase
        .from('meal_plans')
        .select('*')
        .eq('household_id', household.id)
        .eq('week_of', targetWeek)
        .single()

      if (planError && planError.code === 'PGRST116') {
        // No plan exists, create one
        const { data: newPlan, error: createError } = await supabase
          .from('meal_plans')
          .insert({ household_id: household.id, week_of: targetWeek })
          .select()
          .single()

        if (createError) throw createError
        plan = newPlan
      } else if (planError) {
        throw planError
      }

      setMealPlan(plan)

      // Fetch selections with recipe details
      const { data: sels, error: selsError } = await supabase
        .from('meal_plan_selections')
        .select('*, recipes(*)')
        .eq('meal_plan_id', plan.id)
        .order('day_of_week')

      if (selsError) throw selsError
      setSelections(sels || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [household?.id, targetWeek])

  useEffect(() => {
    fetchMealPlan()
  }, [fetchMealPlan])

  async function addSelection(recipeId, dayOfWeek, aiRecipeId = null) {
    if (!mealPlan?.id) return { error: new Error('No meal plan') }

    const { data, error } = await supabase
      .from('meal_plan_selections')
      .insert({
        meal_plan_id: mealPlan.id,
        recipe_id: recipeId,
        ai_recipe_id: aiRecipeId,
        day_of_week: dayOfWeek
      })
      .select('*, recipes(*)')
      .single()

    if (!error) {
      setSelections(prev => [...prev, data])
    }
    return { data, error }
  }

  async function removeSelection(selectionId) {
    const { error } = await supabase
      .from('meal_plan_selections')
      .delete()
      .eq('id', selectionId)

    if (!error) {
      setSelections(prev => prev.filter(s => s.id !== selectionId))
    }
    return { error }
  }

  async function markCooked(selectionId, isCooked = true) {
    const { data, error } = await supabase
      .from('meal_plan_selections')
      .update({ is_cooked: isCooked })
      .eq('id', selectionId)
      .select('*, recipes(*)')
      .single()

    if (!error) {
      setSelections(prev => prev.map(s => s.id === selectionId ? data : s))
    }
    return { data, error }
  }

  async function saveGeneratedOptions(recipeIds) {
    if (!mealPlan?.id) return { error: new Error('No meal plan') }

    const { data, error } = await supabase
      .from('meal_plans')
      .update({ generated_options: recipeIds })
      .eq('id', mealPlan.id)
      .select()
      .single()

    if (!error) {
      setMealPlan(data)
    }
    return { data, error }
  }

  async function activatePlan() {
    if (!mealPlan?.id) return { error: new Error('No meal plan') }

    const { data, error } = await supabase
      .from('meal_plans')
      .update({ status: 'active' })
      .eq('id', mealPlan.id)
      .select()
      .single()

    if (!error) {
      setMealPlan(data)
    }
    return { data, error }
  }

  // Get selections grouped by day
  const selectionsByDay = selections.reduce((acc, sel) => {
    const day = sel.day_of_week
    if (!acc[day]) acc[day] = []
    acc[day].push(sel)
    return acc
  }, {})

  return {
    mealPlan,
    selections,
    selectionsByDay,
    loading,
    error,
    refresh: fetchMealPlan,
    addSelection,
    removeSelection,
    markCooked,
    saveGeneratedOptions,
    activatePlan,
    weekOf: targetWeek
  }
}
