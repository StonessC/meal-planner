-- Households table - shared data container for users
CREATE TABLE households (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'My Household',
  invite_code TEXT UNIQUE DEFAULT substr(md5(random()::text), 1, 8),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Profiles table - extends auth.users
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT,
  household_id UUID REFERENCES households(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Recipes table
CREATE TABLE recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  ingredients JSONB NOT NULL DEFAULT '[]',
  instructions TEXT,
  prep_time INTEGER, -- minutes
  cook_time INTEGER, -- minutes
  total_time INTEGER GENERATED ALWAYS AS (COALESCE(prep_time, 0) + COALESCE(cook_time, 0)) STORED,
  servings INTEGER DEFAULT 4,
  cuisine TEXT,
  protein_type TEXT,
  tags TEXT[] DEFAULT '{}',
  image_url TEXT,
  source_url TEXT,
  is_favorite BOOLEAN DEFAULT false,
  rating INTEGER DEFAULT 0, -- cumulative upvotes/downvotes
  last_made TIMESTAMPTZ,
  times_made INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Pantry items table
CREATE TABLE pantry_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- protein, produce, dairy, pantry, frozen, spice
  quantity_level TEXT NOT NULL DEFAULT 'some', -- plenty, some, low, out
  is_staple BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(household_id, name)
);

-- Meal plans table
CREATE TABLE meal_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  week_of DATE NOT NULL, -- Monday of the week
  generated_options JSONB DEFAULT '[]', -- Recipe IDs that were offered
  status TEXT DEFAULT 'draft', -- draft, active, completed
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(household_id, week_of)
);

-- Meal plan selections (which meals chosen for each day)
CREATE TABLE meal_plan_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id UUID NOT NULL REFERENCES meal_plans(id) ON DELETE CASCADE,
  recipe_id UUID REFERENCES recipes(id) ON DELETE SET NULL,
  ai_recipe_id UUID, -- For AI suggestions not yet in library
  day_of_week INTEGER NOT NULL, -- 0=Sunday, 1=Monday, etc.
  notes TEXT,
  is_cooked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- AI recipe suggestions queue
CREATE TABLE ai_recipe_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  ingredients JSONB NOT NULL DEFAULT '[]',
  instructions TEXT,
  prep_time INTEGER,
  cook_time INTEGER,
  servings INTEGER DEFAULT 4,
  cuisine TEXT,
  protein_type TEXT,
  tags TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'pending', -- pending, try_this_week, tried, approved, rejected
  feedback TEXT,
  feedback_rating INTEGER, -- 1-5 stars after trying
  suggested_at TIMESTAMPTZ DEFAULT now(),
  tried_at TIMESTAMPTZ,
  decided_at TIMESTAMPTZ
);

-- Shopping list items
CREATE TABLE shopping_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  meal_plan_id UUID REFERENCES meal_plans(id) ON DELETE CASCADE,
  ingredient_name TEXT NOT NULL,
  quantity TEXT,
  unit TEXT,
  category TEXT,
  is_purchased BOOLEAN DEFAULT false,
  recipe_sources UUID[] DEFAULT '{}', -- Which recipes need this item
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User preferences
CREATE TABLE user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  favorite_ingredients TEXT[] DEFAULT '{}',
  disliked_ingredients TEXT[] DEFAULT '{}',
  cuisine_weights JSONB DEFAULT '{}', -- e.g., {"Italian": 1.5, "Thai": 0.5}
  dietary_restrictions TEXT[] DEFAULT '{}',
  default_servings INTEGER DEFAULT 4,
  exhausted_mode_threshold INTEGER DEFAULT 20, -- max total time in minutes
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(household_id)
);

-- Enable Row Level Security
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE pantry_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plan_selections ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_recipe_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Profiles: users can read/update their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Households: users can view their own household
CREATE POLICY "Users can view own household" ON households
  FOR SELECT USING (
    id IN (SELECT household_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can insert households" ON households
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own household" ON households
  FOR UPDATE USING (
    id IN (SELECT household_id FROM profiles WHERE id = auth.uid())
  );

-- Helper function to get user's household_id
CREATE OR REPLACE FUNCTION get_user_household_id()
RETURNS UUID AS $$
  SELECT household_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE SQL SECURITY DEFINER;

-- Recipes: household members can CRUD
CREATE POLICY "Household members can view recipes" ON recipes
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "Household members can insert recipes" ON recipes
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "Household members can update recipes" ON recipes
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "Household members can delete recipes" ON recipes
  FOR DELETE USING (household_id = get_user_household_id());

-- Pantry items: household members can CRUD
CREATE POLICY "Household members can view pantry" ON pantry_items
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "Household members can insert pantry" ON pantry_items
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "Household members can update pantry" ON pantry_items
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "Household members can delete pantry" ON pantry_items
  FOR DELETE USING (household_id = get_user_household_id());

-- Meal plans: household members can CRUD
CREATE POLICY "Household members can view meal_plans" ON meal_plans
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "Household members can insert meal_plans" ON meal_plans
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "Household members can update meal_plans" ON meal_plans
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "Household members can delete meal_plans" ON meal_plans
  FOR DELETE USING (household_id = get_user_household_id());

-- Meal plan selections
CREATE POLICY "Household members can view selections" ON meal_plan_selections
  FOR SELECT USING (
    meal_plan_id IN (SELECT id FROM meal_plans WHERE household_id = get_user_household_id())
  );

CREATE POLICY "Household members can insert selections" ON meal_plan_selections
  FOR INSERT WITH CHECK (
    meal_plan_id IN (SELECT id FROM meal_plans WHERE household_id = get_user_household_id())
  );

CREATE POLICY "Household members can update selections" ON meal_plan_selections
  FOR UPDATE USING (
    meal_plan_id IN (SELECT id FROM meal_plans WHERE household_id = get_user_household_id())
  );

CREATE POLICY "Household members can delete selections" ON meal_plan_selections
  FOR DELETE USING (
    meal_plan_id IN (SELECT id FROM meal_plans WHERE household_id = get_user_household_id())
  );

-- AI recipe queue
CREATE POLICY "Household members can view ai_queue" ON ai_recipe_queue
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "Household members can insert ai_queue" ON ai_recipe_queue
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "Household members can update ai_queue" ON ai_recipe_queue
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "Household members can delete ai_queue" ON ai_recipe_queue
  FOR DELETE USING (household_id = get_user_household_id());

-- Shopping list items
CREATE POLICY "Household members can view shopping" ON shopping_list_items
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "Household members can insert shopping" ON shopping_list_items
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "Household members can update shopping" ON shopping_list_items
  FOR UPDATE USING (household_id = get_user_household_id());

CREATE POLICY "Household members can delete shopping" ON shopping_list_items
  FOR DELETE USING (household_id = get_user_household_id());

-- User preferences
CREATE POLICY "Household members can view preferences" ON user_preferences
  FOR SELECT USING (household_id = get_user_household_id());

CREATE POLICY "Household members can insert preferences" ON user_preferences
  FOR INSERT WITH CHECK (household_id = get_user_household_id());

CREATE POLICY "Household members can update preferences" ON user_preferences
  FOR UPDATE USING (household_id = get_user_household_id());

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Indexes for performance
CREATE INDEX idx_recipes_household ON recipes(household_id);
CREATE INDEX idx_recipes_last_made ON recipes(last_made);
CREATE INDEX idx_recipes_cuisine ON recipes(cuisine);
CREATE INDEX idx_recipes_protein ON recipes(protein_type);
CREATE INDEX idx_pantry_household ON pantry_items(household_id);
CREATE INDEX idx_pantry_category ON pantry_items(category);
CREATE INDEX idx_meal_plans_household_week ON meal_plans(household_id, week_of);
CREATE INDEX idx_ai_queue_household_status ON ai_recipe_queue(household_id, status);
CREATE INDEX idx_shopping_household_plan ON shopping_list_items(household_id, meal_plan_id);
