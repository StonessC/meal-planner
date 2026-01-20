# Meal Planning System - Project Specification

**Created:** January 19, 2026  
**Status:** Ready for Implementation  
**Priority:** Medium - Quality of life improvement  
**Dependency:** Recipe collection from Cameron (template included below)

---

## Problem Statement

Cameron wants to cook more (4-5 dinners per week, plus pack lunches during busy season) but the activation energy required to decide what to make, check what's available, and create shopping lists prevents consistent follow-through. The goal is to remove decisions and reduce friction, similar to how meal kit services like GoodFood present curated options.

**Current state:**
- ~20 go-to recipes that get rotated
- No systematic meal planning
- Shopping trips are ad-hoc
- During busy season (spring-fall), defaults to fast food for lunches on the road
- Wife may or may not use the system

---

## Proposed Solution

A standalone web application that:
- Tracks pantry/fridge inventory
- Maintains a library of saved/preferred recipes
- Generates weekly meal plans with multiple options to choose from (GoodFood-style)
- Learns preferences over time through upvote/downvote feedback
- Outputs consolidated shopping lists

---

## Features

### MVP (v1)

**Recipe Library:**
- Add recipes manually (name, ingredients, instructions, prep time, cuisine tags)
- Import recipes from URL (parse common recipe sites)
- Tag recipes: cuisine type, protein, cooking method, prep time category
- Mark favorites
- "Haven't made in a while" flag (auto-calculated from last-made date)

**Pantry Tracking:**
- Simple ingredient inventory (item + approximate quantity: plenty/some/low/out)
- Quick-add from shopping list purchases
- Depletion tracking (mark items as used/low/out)
- Staples list (always keep stocked)

**Weekly Meal Plan Generation:**
- Generate 8-10 dinner options for the week based on:
  - Pantry inventory (prioritize using what's available)
  - Saved preferences and favorites
  - Protein rotation (don't repeat same protein consecutively)
  - Ingredient affinities (suggest recipes with ingredients user likes)
  - "Haven't made in a while" weighting
- User selects 4-5 meals from generated options
- Drag-and-drop to assign meals to specific days (optional)

**Preference Learning:**
- Upvote/downvote meals after cooking
- Thumbs up = suggest more often
- Thumbs down = suggest less often (but don't remove from library)
- Track which recipes get selected vs. skipped in generation

**Shopping List:**
- Auto-generated from selected meal plan
- Subtracts pantry inventory (don't buy what you have)
- Consolidates duplicate ingredients across recipes
- Add manual items
- Checkbox interface for shopping
- Staples auto-add option

**Exhausted Mode:**
- Filter to only show recipes with < 20 minute prep time
- Can be toggled during meal plan generation
- For those "I don't have energy to cook" days

### Future (v2+)

**Lunch Planning:**
- Separate lunch meal plan for work season
- "Road lunch" tag for meals that travel well without reheating
- Batch cooking suggestions (make extra for lunches)

**Advanced Features:**
- Leftover logic (roast chicken Sunday → chicken salad Tuesday)
- Recipe scaling (cooking for 2 vs. 4)
- Nutritional information tracking
- Meal prep day planner (weekend batch cooking)
- Share meal plan with wife (if she wants to use it)
- Grocery delivery integration (Instacart, etc.)

---

## Technical Specification

### Stack

- **Framework:** React with Vite (consistent with other tools built)
- **Styling:** Tailwind CSS
- **Storage:** LocalStorage for MVP, consider SQLite or Supabase for v2 if data grows
- **Recipe Parsing:** Recipe schema scraper library (to be selected - options include recipe-scrapers for Python or similar JS libraries)
- **LLM Integration (optional):** Claude API for meal plan generation and recipe suggestions

### Data Models

**Recipe:**
```javascript
{
  id: string,
  name: string,
  ingredients: [
    { name: string, quantity: string, unit: string }
  ],
  instructions: string[], // array of steps
  prepTime: number, // minutes
  cookTime: number, // minutes
  totalTime: number, // calculated
  servings: number,
  cuisine: string[], // e.g., ["Italian", "Quick"]
  protein: string, // e.g., "chicken", "beef", "pork", "fish", "vegetarian"
  tags: string[], // user-defined tags
  sourceUrl: string | null,
  favorite: boolean,
  lastMade: date | null,
  rating: number, // -1 (downvote), 0 (neutral), 1 (upvote)
  timesSelected: number,
  timesSkipped: number,
  createdAt: date,
  updatedAt: date
}
```

**Pantry Item:**
```javascript
{
  id: string,
  name: string,
  quantity: string, // "plenty", "some", "low", "out"
  category: string, // "protein", "produce", "dairy", "pantry", "frozen", "spice"
  isStaple: boolean,
  lastUpdated: date
}
```

**Meal Plan:**
```javascript
{
  id: string,
  weekOf: date, // Monday of the week
  generatedOptions: [recipeId], // 8-10 options shown
  selectedMeals: [
    { recipeId: string, day: string | null, cooked: boolean }
  ],
  shoppingList: [
    { ingredient: string, quantity: string, checked: boolean, addedManually: boolean }
  ],
  createdAt: date
}
```

**User Preferences:**
```javascript
{
  favoriteIngredients: string[],
  dislikedIngredients: string[],
  cuisinePreferences: { [cuisine: string]: number }, // weighting
  defaultServings: number,
  exhaustedModeMaxTime: number, // default 20 minutes
}
```

### Generation Algorithm

1. **Filter eligible recipes:**
   - Exclude recently made (configurable, default last 2 weeks) unless favorite
   - Exclude heavily downvoted (rating sum < -3)
   - If exhausted mode: totalTime < exhaustedModeMaxTime only

2. **Score remaining recipes:**
   - +3 if uses 2+ pantry items currently in stock
   - +2 if marked as favorite
   - +2 if "haven't made in a while" (> 30 days since lastMade)
   - +1 per upvote (from rating history)
   - -1 per downvote
   - +1 if contains favoriteIngredients
   - -2 if contains dislikedIngredients
   - Protein rotation penalty: -5 if same protein as adjacent day's selection

3. **Select diverse options:**
   - Pick top 10-12 by score
   - Ensure at least 3 different proteins represented
   - Ensure mix of prep times (at least 2 quick options < 30 min)
   - Random shuffle within score tiers for variety

4. **Present to user:**
   - Show options as cards with:
     - Recipe name and image (if available)
     - Prep time badge
     - Protein type
     - Pantry match indicator (checkmark if ingredients on hand)
     - Last made date
   - Allow selection of 4-5 for the week
   - Optional: assign to specific days

### User Interface

**Main Views:**

1. **This Week** (default/home)
   - Current meal plan overview
   - Today's recipe highlighted
   - Quick access to shopping list
   - "What's for dinner?" prominent display

2. **Generate Plan**
   - Toggle: Exhausted mode on/off
   - Generated options grid (8-10 recipe cards)
   - Click to select/deselect meals
   - Drag to reorder or assign to days
   - "Generate shopping list" button
   - "Regenerate options" button

3. **Recipes**
   - Searchable/filterable recipe list
   - Filter by: cuisine, protein, prep time, favorites
   - Add new recipe button (manual or URL import)
   - Recipe detail view with edit capability
   - Quick favorite toggle (heart icon)
   - Quick rating (thumbs up/down)

4. **Pantry**
   - Inventory list grouped by category
   - Quick quantity adjustment (plenty → some → low → out)
   - Staples section (always show, highlight when low)
   - "Just went shopping" button - shows recent shopping list items to mark as stocked
   - Add item manually

5. **Shopping List**
   - Checkbox list for shopping
   - Grouped by category (produce, meat, dairy, etc.)
   - Shows which recipe needs each item
   - Manual add item
   - "Mark all purchased" → updates pantry
   - Share/export option (copy to clipboard, text to wife)

### File Structure

```
meal-planner/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── index.css
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.jsx
│   │   │   ├── Navigation.jsx
│   │   │   └── Layout.jsx
│   │   ├── recipes/
│   │   │   ├── RecipeCard.jsx
│   │   │   ├── RecipeDetail.jsx
│   │   │   ├── RecipeForm.jsx
│   │   │   ├── RecipeList.jsx
│   │   │   └── RecipeImporter.jsx
│   │   ├── mealplan/
│   │   │   ├── WeekView.jsx
│   │   │   ├── MealPlanGenerator.jsx
│   │   │   ├── OptionCard.jsx
│   │   │   └── DayAssignment.jsx
│   │   ├── pantry/
│   │   │   ├── PantryManager.jsx
│   │   │   ├── PantryItem.jsx
│   │   │   └── StaplesList.jsx
│   │   └── shopping/
│   │       ├── ShoppingList.jsx
│   │       └── ShoppingItem.jsx
│   ├── hooks/
│   │   ├── useRecipes.js
│   │   ├── usePantry.js
│   │   ├── useMealPlan.js
│   │   ├── usePreferences.js
│   │   └── useLocalStorage.js
│   ├── utils/
│   │   ├── recipeScorer.js
│   │   ├── shoppingListGenerator.js
│   │   ├── recipeParser.js
│   │   ├── ingredientMatcher.js
│   │   └── localStorage.js
│   └── data/
│       └── seedRecipes.js  // Cameron's go-to recipes
└── README.md
```

---

## Recipe Collection Template

**Instructions for Cameron:** Fill in your ~20 go-to recipes below. Don't worry about exact measurements if you cook by feel - rough estimates are fine. The goal is to have enough info to generate shopping lists and recognize when you have ingredients on hand.

---

### Recipe 1: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 2: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 3: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 4: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 5: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 6: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 7: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 8: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 9: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 10: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 11: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 12: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 13: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 14: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 15: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 16: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 17: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 18: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 19: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipe 20: ____________________

**Cuisine:** ________________  
**Protein:** ________________  
**Prep Time:** ______ min  
**Cook Time:** ______ min  
**Difficulty:** Easy / Medium / Involved  
**Good for:** Weeknight / Weekend / Meal prep / Leftovers  

**Ingredients:**
- 
- 
- 
- 
- 

**Basic Method:**


**Notes:**


---

### Recipes to Try (Wishlist)

Recipes you want to try or have made occasionally but aren't yet go-tos:

1. 
2. 
3. 
4. 
5. 

---

## Pantry Staples Checklist

Things you always (or should always) have on hand:

**Proteins:**
- [ ] 
- [ ] 
- [ ] 

**Carbs/Grains:**
- [ ] 
- [ ] 
- [ ] 

**Produce (usually have):**
- [ ] 
- [ ] 
- [ ] 

**Canned/Jarred:**
- [ ] 
- [ ] 
- [ ] 

**Spices/Seasonings:**
- [ ] 
- [ ] 
- [ ] 

**Dairy/Fridge:**
- [ ] 
- [ ] 
- [ ] 

**Frozen:**
- [ ] 
- [ ] 
- [ ] 

---

## Preferences & Notes

**Cuisines you particularly enjoy:**


**Ingredients you love:**


**Ingredients you dislike or avoid:**


**Cooking methods you prefer:**
(e.g., sheet pan, one-pot, grill, instant pot, slow cooker, stir-fry)


**Time constraints:**
- Weeknights: max ______ minutes
- Weekends: willing to spend ______ on cooking projects

**Other notes:**


---

## Success Criteria

- Generate a weekly meal plan in < 2 minutes
- Reduce "what should I make for dinner" decisions to near-zero
- Shopping list accuracy (no missing ingredients, minimal waste)
- Actually cook 4-5 dinners per week (track via habit tracker)
- Pack lunches during busy season instead of fast food
- Wife engages with it (nice to have, not required)

---

## Open Questions

1. **Initial recipe seeding:** Start with Cameron's recipes only, or include some generic well-rated recipes?

2. **Ingredient granularity:** How specific should pantry tracking be? (e.g., "chicken" vs "chicken breast" vs "boneless skinless chicken breast")

3. **Shared data:** If wife uses it, shared recipe library and pantry? Or separate instances?

4. **Recipe URL parsing:** Which sites to prioritize for import? (AllRecipes, Serious Eats, Budget Bytes, etc.)

5. **Mobile-first or desktop-first?** Where will this primarily be used - phone while shopping, or computer for planning?

---

## Prerequisites

Before building:
- [ ] Cameron fills out recipe collection section (at least 10-15 recipes)
- [ ] Decide on pantry tracking granularity
- [ ] Confirm primary device usage (mobile vs desktop)
- [ ] Test recipe URL parsing with target sites

---

*Specification ready for Claude Code implementation once recipe data is provided.*
