import { MEAL_PLAN_SCORING } from '../lib/constants'

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

export function scoreRecipe(recipe, context) {
  const {
    pantryItems = [],
    preferences = {},
    recentRecipes = [],
    adjacentProteins = []
  } = context

  let score = 0
  const reasons = []

  // Filter out if recently made (within 2 weeks)
  if (recipe.last_made) {
    const lastMadeDate = new Date(recipe.last_made)
    if (Date.now() - lastMadeDate < TWO_WEEKS_MS) {
      return { score: -1000, reasons: ['Made within last 2 weeks'], filtered: true }
    }
  }

  // Filter out heavily downvoted recipes
  if (recipe.rating < -3) {
    return { score: -1000, reasons: ['Rating below -3'], filtered: true }
  }

  // +3 if uses 2+ pantry items in stock
  const inStockItems = pantryItems.filter(
    p => p.quantity_level === 'plenty' || p.quantity_level === 'some'
  )
  const inStockNames = inStockItems.map(p => p.name.toLowerCase())

  const recipeIngredients = (recipe.ingredients || []).map(ing =>
    typeof ing === 'string' ? ing.toLowerCase() : (ing.name || '').toLowerCase()
  )

  const matchingPantryItems = recipeIngredients.filter(ing =>
    inStockNames.some(p => ing.includes(p) || p.includes(ing))
  )

  if (matchingPantryItems.length >= 2) {
    score += MEAL_PLAN_SCORING.PANTRY_MATCH_BONUS
    reasons.push(`Uses ${matchingPantryItems.length} pantry items`)
  }

  // +2 if favorite
  if (recipe.is_favorite) {
    score += MEAL_PLAN_SCORING.FAVORITE_BONUS
    reasons.push('Favorite recipe')
  }

  // +2 if not made in 30+ days
  if (recipe.last_made) {
    const lastMadeDate = new Date(recipe.last_made)
    if (Date.now() - lastMadeDate > THIRTY_DAYS_MS) {
      score += MEAL_PLAN_SCORING.NOT_RECENT_BONUS
      reasons.push('Not made in 30+ days')
    }
  } else {
    // Never made - treat as not recent
    score += MEAL_PLAN_SCORING.NOT_RECENT_BONUS
    reasons.push('Never made before')
  }

  // +1/-1 per upvote/downvote (rating is cumulative)
  if (recipe.rating !== 0) {
    score += recipe.rating * MEAL_PLAN_SCORING.UPVOTE_VALUE
    reasons.push(`Rating: ${recipe.rating > 0 ? '+' : ''}${recipe.rating}`)
  }

  // +1 if contains favorite ingredients
  const favoriteIngs = (preferences.favorite_ingredients || []).map(i => i.toLowerCase())
  const hasFavoriteIng = recipeIngredients.some(ing =>
    favoriteIngs.some(f => ing.includes(f) || f.includes(ing))
  )
  if (hasFavoriteIng) {
    score += MEAL_PLAN_SCORING.FAVORITE_INGREDIENT
    reasons.push('Contains favorite ingredient')
  }

  // -2 if contains disliked ingredients
  const dislikedIngs = (preferences.disliked_ingredients || []).map(i => i.toLowerCase())
  const hasDislikedIng = recipeIngredients.some(ing =>
    dislikedIngs.some(d => ing.includes(d) || d.includes(ing))
  )
  if (hasDislikedIng) {
    score += MEAL_PLAN_SCORING.DISLIKED_INGREDIENT
    reasons.push('Contains disliked ingredient')
  }

  // -5 protein rotation penalty
  const recipeProtein = (recipe.protein_type || '').toLowerCase()
  if (recipeProtein && adjacentProteins.some(p => p.toLowerCase() === recipeProtein)) {
    score += MEAL_PLAN_SCORING.PROTEIN_ROTATION_PENALTY
    reasons.push('Same protein as adjacent day')
  }

  // Apply cuisine weight if set
  const cuisineWeights = preferences.cuisine_weights || {}
  const recipeCuisine = recipe.cuisine
  if (recipeCuisine && cuisineWeights[recipeCuisine]) {
    const weight = cuisineWeights[recipeCuisine]
    score = Math.round(score * weight)
    if (weight !== 1) {
      reasons.push(`Cuisine weight: ${weight}x`)
    }
  }

  return { score, reasons, filtered: false }
}

export function generateMealOptions(recipes, context, options = {}) {
  const {
    count = 10,
    exhaustedMode = false,
    exhaustedThreshold = 20,
    minProteins = 3,
    minQuickOptions = 2,
    quickThreshold = 30
  } = options

  let candidateRecipes = [...recipes]

  // Filter for exhausted mode (quick recipes only)
  if (exhaustedMode) {
    candidateRecipes = candidateRecipes.filter(r =>
      (r.total_time || r.prep_time + r.cook_time || 999) <= exhaustedThreshold
    )
  }

  // Score all recipes
  const scoredRecipes = candidateRecipes.map(recipe => ({
    recipe,
    ...scoreRecipe(recipe, context)
  }))

  // Filter out excluded recipes
  const eligibleRecipes = scoredRecipes.filter(sr => !sr.filtered)

  // Sort by score descending
  eligibleRecipes.sort((a, b) => b.score - a.score)

  // Select top recipes while ensuring variety
  const selected = []
  const proteins = new Set()
  let quickCount = 0

  for (const sr of eligibleRecipes) {
    if (selected.length >= count) break

    const recipe = sr.recipe
    const protein = recipe.protein_type
    const isQuick = (recipe.total_time || recipe.prep_time + recipe.cook_time || 999) <= quickThreshold

    // Track protein variety
    if (protein) proteins.add(protein)

    // Track quick options
    if (isQuick) quickCount++

    selected.push(sr)
  }

  // If we don't have enough protein variety, try to add more
  if (proteins.size < minProteins) {
    const missingProteins = eligibleRecipes.filter(
      sr => !selected.includes(sr) && sr.recipe.protein_type && !proteins.has(sr.recipe.protein_type)
    )

    for (const sr of missingProteins) {
      if (proteins.size >= minProteins) break
      if (selected.length < count + 2) {
        selected.push(sr)
        proteins.add(sr.recipe.protein_type)
      }
    }
  }

  // If we don't have enough quick options, try to add more
  if (quickCount < minQuickOptions && !exhaustedMode) {
    const quickRecipes = eligibleRecipes.filter(
      sr => !selected.includes(sr) &&
        (sr.recipe.total_time || sr.recipe.prep_time + sr.recipe.cook_time || 999) <= quickThreshold
    )

    for (const sr of quickRecipes) {
      if (quickCount >= minQuickOptions) break
      if (selected.length < count + 2) {
        selected.push(sr)
        quickCount++
      }
    }
  }

  // Re-sort by score and trim to count
  selected.sort((a, b) => b.score - a.score)

  return selected.slice(0, Math.max(count, 8)).map(sr => ({
    ...sr.recipe,
    _score: sr.score,
    _reasons: sr.reasons
  }))
}
