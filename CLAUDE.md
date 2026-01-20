# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A personal meal planning web application to reduce decision fatigue around weekly dinner planning. The app generates curated meal options (similar to GoodFood/HelloFresh), tracks pantry inventory, and produces shopping lists.

**Status:** Pre-implementation (specification only in `Spec_Meal_Planning_System.md`)

## Tech Stack

- **Framework:** React with Vite
- **Styling:** Tailwind CSS
- **Storage:** LocalStorage (MVP), SQLite/Supabase (v2)
- **Optional:** Claude API for meal plan generation suggestions

## Build Commands (once implemented)

```bash
npm install          # Install dependencies
npm run dev          # Start dev server
npm run build        # Production build
npm run preview      # Preview production build
```

## Architecture

### Data Flow
LocalStorage → Custom Hooks → React Components

### Core Data Models (see spec for full schemas)
- **Recipe** - name, ingredients, instructions, times, tags, rating, lastMade
- **Pantry Item** - name, quantity level (plenty/some/low/out), category, isStaple
- **Meal Plan** - weekOf, generatedOptions, selectedMeals, shoppingList
- **User Preferences** - favorite/disliked ingredients, cuisine weights

### Key Business Logic

**Meal Plan Generation Algorithm** (`src/utils/recipeScorer.js`):
1. Filter: Exclude recently made (2 weeks), heavily downvoted (< -3 rating)
2. Score each recipe:
   - +3 if uses 2+ pantry items in stock
   - +2 if favorite
   - +2 if not made in 30+ days
   - +1/-1 per upvote/downvote
   - +1 if contains favorite ingredients
   - -2 if contains disliked ingredients
   - -5 protein rotation penalty (same protein as adjacent day)
3. Select top 10-12, ensuring 3+ proteins and 2+ quick options (<30 min)
4. Present as selectable cards; user picks 4-5 for the week

**Shopping List Generation** (`src/utils/shoppingListGenerator.js`):
- Consolidate ingredients across selected recipes
- Subtract pantry inventory
- Group by category

### Component Organization
- `src/components/layout/` - Header, Navigation, Layout
- `src/components/recipes/` - RecipeCard, RecipeDetail, RecipeForm, RecipeList, RecipeImporter
- `src/components/mealplan/` - WeekView, MealPlanGenerator, OptionCard, DayAssignment
- `src/components/pantry/` - PantryManager, PantryItem, StaplesList
- `src/components/shopping/` - ShoppingList, ShoppingItem

### Custom Hooks
- `useRecipes` - CRUD for recipe library
- `usePantry` - inventory management
- `useMealPlan` - weekly plan state
- `usePreferences` - user settings
- `useLocalStorage` - persistence wrapper

## Key Features

- **Exhausted Mode:** Filter to recipes < 20 min total time
- **Recipe Import:** Parse recipes from URLs (recipe schema scraper)
- **Preference Learning:** Upvote/downvote adjusts future suggestions
- **Pantry Match Indicator:** Shows which recipes use ingredients on hand
