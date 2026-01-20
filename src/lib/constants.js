export const QUANTITY_LEVELS = {
  PLENTY: 'plenty',
  SOME: 'some',
  LOW: 'low',
  OUT: 'out'
}

export const PANTRY_CATEGORIES = {
  PROTEIN: 'protein',
  PRODUCE: 'produce',
  DAIRY: 'dairy',
  PANTRY: 'pantry',
  FROZEN: 'frozen',
  SPICE: 'spice'
}

export const CUISINE_TYPES = [
  'Italian',
  'Mexican',
  'Asian',
  'American',
  'Mediterranean',
  'Indian',
  'Thai',
  'Japanese',
  'Chinese',
  'Korean',
  'French',
  'Greek',
  'Middle Eastern',
  'Other'
]

export const PROTEIN_TYPES = [
  'Chicken',
  'Beef',
  'Pork',
  'Fish',
  'Shrimp',
  'Tofu',
  'Turkey',
  'Lamb',
  'Vegetarian',
  'Other'
]

export const MEAL_PLAN_SCORING = {
  PANTRY_MATCH_BONUS: 3,      // +3 if uses 2+ pantry items in stock
  FAVORITE_BONUS: 2,          // +2 if marked as favorite
  NOT_RECENT_BONUS: 2,        // +2 if not made in 30+ days
  UPVOTE_VALUE: 1,            // +1 per upvote
  DOWNVOTE_VALUE: -1,         // -1 per downvote
  FAVORITE_INGREDIENT: 1,     // +1 if contains favorite ingredient
  DISLIKED_INGREDIENT: -2,    // -2 if contains disliked ingredient
  PROTEIN_ROTATION_PENALTY: -5 // -5 if same protein as adjacent day
}

export const AI_QUEUE_STATUS = {
  PENDING: 'pending',
  TRY_THIS_WEEK: 'try_this_week',
  TRIED: 'tried',
  APPROVED: 'approved',
  REJECTED: 'rejected'
}
