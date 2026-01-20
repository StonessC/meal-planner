import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { household_id, count = 3, preferences = {} } = await req.json()

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get OpenAI API key
    const openaiKey = Deno.env.get('OPENAI_API_KEY')
    if (!openaiKey) {
      throw new Error('OpenAI API key not configured')
    }

    // Fetch existing recipes for context
    const { data: existingRecipes } = await supabase
      .from('recipes')
      .select('name, cuisine, protein_type')
      .eq('household_id', household_id)
      .limit(20)

    // Fetch pantry items
    const { data: pantryItems } = await supabase
      .from('pantry_items')
      .select('name, quantity_level')
      .eq('household_id', household_id)
      .in('quantity_level', ['plenty', 'some'])

    // Fetch user preferences
    const { data: userPrefs } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('household_id', household_id)
      .single()

    // Build the prompt
    const existingNames = existingRecipes?.map(r => r.name).join(', ') || 'none yet'
    const pantryList = pantryItems?.map(p => p.name).join(', ') || 'unknown'
    const favoriteIngs = userPrefs?.favorite_ingredients?.join(', ') || 'none specified'
    const dislikedIngs = userPrefs?.disliked_ingredients?.join(', ') || 'none specified'
    const restrictions = userPrefs?.dietary_restrictions?.join(', ') || 'none'

    const prompt = `Generate ${count} unique dinner recipe suggestions for a household meal planner app.

Context:
- Existing recipes they have: ${existingNames}
- Ingredients they have in stock: ${pantryList}
- Favorite ingredients: ${favoriteIngs}
- Disliked ingredients: ${dislikedIngs}
- Dietary restrictions: ${restrictions}

Requirements:
1. Suggest recipes that are DIFFERENT from their existing collection
2. Prioritize recipes that use ingredients they already have
3. Avoid disliked ingredients entirely
4. Include a mix of cuisines and proteins
5. Include at least one quick recipe (under 30 min total time)

Return a JSON array with exactly ${count} recipes. Each recipe should have:
- name: string (recipe name)
- description: string (1-2 sentence description)
- ingredients: array of strings (e.g., "2 cups flour", "1 lb chicken breast")
- instructions: string (step-by-step cooking instructions)
- prep_time: number (minutes)
- cook_time: number (minutes)
- servings: number
- cuisine: string (e.g., "Italian", "Mexican", "Asian")
- protein_type: string (e.g., "Chicken", "Beef", "Vegetarian")
- tags: array of strings (e.g., "quick", "weeknight", "comfort food")

Return ONLY the JSON array, no other text.`

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful cooking assistant that generates creative, practical dinner recipes. Always respond with valid JSON only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 3000,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OpenAI API error: ${error}`)
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    if (!content) {
      throw new Error('No content in OpenAI response')
    }

    // Parse the JSON response
    let recipes
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        recipes = JSON.parse(jsonMatch[0])
      } else {
        recipes = JSON.parse(content)
      }
    } catch (e) {
      console.error('Failed to parse recipes:', content)
      throw new Error('Failed to parse recipe suggestions')
    }

    // Insert recipes into ai_recipe_queue
    const recipesToInsert = recipes.map((recipe: any) => ({
      household_id,
      name: recipe.name,
      description: recipe.description,
      ingredients: recipe.ingredients,
      instructions: recipe.instructions,
      prep_time: recipe.prep_time,
      cook_time: recipe.cook_time,
      servings: recipe.servings || 4,
      cuisine: recipe.cuisine,
      protein_type: recipe.protein_type,
      tags: recipe.tags || [],
      status: 'pending'
    }))

    const { data: insertedRecipes, error: insertError } = await supabase
      .from('ai_recipe_queue')
      .insert(recipesToInsert)
      .select()

    if (insertError) {
      throw insertError
    }

    return new Response(
      JSON.stringify({ success: true, recipes: insertedRecipes }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
