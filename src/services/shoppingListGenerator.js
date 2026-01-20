import { PANTRY_CATEGORIES } from '../lib/constants'

// Common ingredient category mappings
const CATEGORY_KEYWORDS = {
  protein: ['chicken', 'beef', 'pork', 'fish', 'salmon', 'shrimp', 'tofu', 'turkey', 'lamb', 'bacon', 'sausage', 'ground'],
  produce: ['onion', 'garlic', 'tomato', 'pepper', 'lettuce', 'spinach', 'carrot', 'celery', 'broccoli', 'mushroom', 'zucchini', 'potato', 'lemon', 'lime', 'avocado', 'cilantro', 'parsley', 'basil', 'ginger', 'scallion', 'green onion'],
  dairy: ['milk', 'cheese', 'butter', 'cream', 'yogurt', 'egg', 'sour cream', 'parmesan'],
  pantry: ['oil', 'flour', 'sugar', 'rice', 'pasta', 'noodle', 'bread', 'tortilla', 'can', 'broth', 'stock', 'sauce', 'vinegar', 'honey', 'soy sauce'],
  frozen: ['frozen', 'ice cream'],
  spice: ['salt', 'pepper', 'cumin', 'paprika', 'oregano', 'thyme', 'cinnamon', 'chili', 'curry', 'cayenne']
}

function guessCategory(ingredientName) {
  const lower = ingredientName.toLowerCase()

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) {
      return category
    }
  }

  return 'pantry' // default
}

function parseIngredient(ingredient) {
  // Handle both string and object formats
  if (typeof ingredient === 'object' && ingredient !== null) {
    return {
      name: ingredient.name || '',
      quantity: ingredient.quantity || '',
      unit: ingredient.unit || ''
    }
  }

  // Parse string format like "2 cups flour" or "1 lb chicken breast"
  const str = String(ingredient).trim()

  // Common patterns:
  // "2 cups flour"
  // "1/2 cup sugar"
  // "1 lb chicken breast"
  // "salt and pepper to taste"
  // "3 cloves garlic, minced"

  // Try to extract quantity and unit
  const match = str.match(/^([\d\/\s.]+)?\s*(cup|cups|tbsp|tsp|tablespoon|tablespoons|teaspoon|teaspoons|lb|lbs|pound|pounds|oz|ounce|ounces|g|kg|ml|l|can|cans|bunch|clove|cloves|piece|pieces|slice|slices)?\s*(.+)/i)

  if (match) {
    return {
      quantity: (match[1] || '').trim(),
      unit: (match[2] || '').trim(),
      name: (match[3] || str).trim()
    }
  }

  return {
    name: str,
    quantity: '',
    unit: ''
  }
}

function normalizeIngredientName(name) {
  // Remove preparation instructions
  return name
    .replace(/,.*$/, '') // Remove everything after comma
    .replace(/\(.*\)/, '') // Remove parenthetical
    .replace(/(minced|diced|chopped|sliced|crushed|fresh|dried|ground|to taste|optional)/gi, '')
    .trim()
    .toLowerCase()
}

export function generateShoppingList(selectedRecipes, pantryItems = []) {
  // Get all ingredients from selected recipes
  const allIngredients = []

  for (const recipe of selectedRecipes) {
    const ingredients = recipe.ingredients || []
    for (const ing of ingredients) {
      const parsed = parseIngredient(ing)
      allIngredients.push({
        ...parsed,
        recipeId: recipe.id,
        recipeName: recipe.name
      })
    }
  }

  // Consolidate same ingredients
  const consolidated = new Map()

  for (const ing of allIngredients) {
    const normalizedName = normalizeIngredientName(ing.name)
    if (!normalizedName) continue

    if (consolidated.has(normalizedName)) {
      const existing = consolidated.get(normalizedName)
      existing.recipeSources.push(ing.recipeId)
      existing.recipeNames.push(ing.recipeName)

      // Try to combine quantities (simplified - just list both if different)
      if (ing.quantity && existing.quantity !== ing.quantity) {
        existing.quantity = `${existing.quantity}, ${ing.quantity}`
      }
    } else {
      consolidated.set(normalizedName, {
        ingredient_name: ing.name,
        normalizedName,
        quantity: ing.quantity,
        unit: ing.unit,
        category: guessCategory(ing.name),
        recipeSources: [ing.recipeId],
        recipeNames: [ing.recipeName]
      })
    }
  }

  // Subtract pantry inventory
  const inStockItems = pantryItems
    .filter(p => p.quantity_level === 'plenty' || p.quantity_level === 'some')
    .map(p => p.name.toLowerCase())

  const shoppingList = []

  for (const [name, item] of consolidated) {
    // Check if we have this in pantry
    const inPantry = inStockItems.some(p =>
      name.includes(p) || p.includes(name)
    )

    if (!inPantry) {
      shoppingList.push({
        ingredient_name: item.ingredient_name,
        quantity: item.quantity,
        unit: item.unit,
        category: item.category,
        recipe_sources: item.recipeSources.filter((v, i, a) => a.indexOf(v) === i) // unique
      })
    }
  }

  // Sort by category then name
  const categoryOrder = ['protein', 'produce', 'dairy', 'pantry', 'frozen', 'spice', 'other']
  shoppingList.sort((a, b) => {
    const catA = categoryOrder.indexOf(a.category)
    const catB = categoryOrder.indexOf(b.category)
    if (catA !== catB) return catA - catB
    return a.ingredient_name.localeCompare(b.ingredient_name)
  })

  return shoppingList
}

export function groupByCategory(items) {
  return items.reduce((acc, item) => {
    const cat = item.category || 'other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {})
}

export const CATEGORY_LABELS = {
  protein: 'Protein',
  produce: 'Produce',
  dairy: 'Dairy & Eggs',
  pantry: 'Pantry',
  frozen: 'Frozen',
  spice: 'Spices',
  other: 'Other'
}
