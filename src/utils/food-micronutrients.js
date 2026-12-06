// ─────────────────────────────────────────────────────────────────────────────
// FOOD MICRONUTRIENTS — per-100g CIQUAL (ANSES) & USDA FoodData Central
// fiber, vitamin & mineral profiles keyed by the SAME name used in FOOD_DB
// (nutrition-db.js) so every logged meal and generated meal plan gets real
// macro + fiber + vitamin/mineral totals automatically.
// Units match micronutrients.js's BASE_RDA so this table, brand variants and
// OpenFoodFacts scans all share one display/summing path.
// ─────────────────────────────────────────────────────────────────────────────
import { EXTRA_FOOD_MICRO_PROFILES } from './food-micros-extra.js';

const BASE_MICRO_PROFILES = {
  // ── Protéines ──
  'Eggs': { fiber: 0, vitaminA: 160, vitaminC: 0, vitaminD: 2, vitaminE: 1.05, vitaminK: 0.3, vitaminB1: 0.04, vitaminB2: 0.46, vitaminB3: 0.08, vitaminB6: 0.17, vitaminB9: 47, vitaminB12: 0.9, calcium: 50, iron: 1.2, magnesium: 10, zinc: 1.1, potassium: 126, sodium: 124, phosphorus: 198, selenium: 30.7 },
  'Chicken thigh': { fiber: 0, vitaminA: 30, vitaminC: 0, vitaminD: 0.1, vitaminE: 0.25, vitaminK: 2.5, vitaminB1: 0.08, vitaminB2: 0.2, vitaminB3: 5.8, vitaminB6: 0.35, vitaminB9: 7, vitaminB12: 0.35, calcium: 12, iron: 1.3, magnesium: 20, zinc: 2.2, potassium: 240, sodium: 80, phosphorus: 185, selenium: 21 },
  'Sardines (canned)': { fiber: 0, vitaminA: 32, vitaminC: 0, vitaminD: 4.8, vitaminE: 2.0, vitaminK: 2.6, vitaminB1: 0.08, vitaminB2: 0.23, vitaminB3: 5.2, vitaminB6: 0.17, vitaminB9: 10, vitaminB12: 8.9, calcium: 380, iron: 2.9, magnesium: 39, zinc: 1.3, potassium: 397, sodium: 505, phosphorus: 490, selenium: 52.7 },
  'Lentils (cooked)': { fiber: 7.9, vitaminA: 1, vitaminC: 1.5, vitaminD: 0, vitaminE: 0.11, vitaminK: 1.7, vitaminB1: 0.17, vitaminB2: 0.07, vitaminB3: 1.06, vitaminB6: 0.18, vitaminB9: 181, vitaminB12: 0, calcium: 19, iron: 3.3, magnesium: 36, zinc: 1.3, potassium: 369, sodium: 2, phosphorus: 180, selenium: 2.8 },
  'Chickpeas (cooked)': { fiber: 7.6, vitaminA: 1, vitaminC: 1.3, vitaminD: 0, vitaminE: 0.35, vitaminK: 4.0, vitaminB1: 0.12, vitaminB2: 0.06, vitaminB3: 0.53, vitaminB6: 0.14, vitaminB9: 172, vitaminB12: 0, calcium: 49, iron: 2.9, magnesium: 48, zinc: 1.5, potassium: 291, sodium: 7, phosphorus: 168, selenium: 3.7 },
  'Black beans (cooked)': { fiber: 8.7, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0.87, vitaminK: 3.3, vitaminB1: 0.24, vitaminB2: 0.06, vitaminB3: 0.51, vitaminB6: 0.07, vitaminB9: 149, vitaminB12: 0, calcium: 27, iron: 2.1, magnesium: 70, zinc: 1.1, potassium: 355, sodium: 1, phosphorus: 140, selenium: 1.2 },
  'Chicken breast': { fiber: 0, vitaminA: 6, vitaminC: 0, vitaminD: 0.1, vitaminE: 0.27, vitaminK: 0.3, vitaminB1: 0.07, vitaminB2: 0.11, vitaminB3: 13.7, vitaminB6: 0.6, vitaminB9: 4, vitaminB12: 0.34, calcium: 15, iron: 0.7, magnesium: 29, zinc: 1.0, potassium: 256, sodium: 74, phosphorus: 228, selenium: 27.6 },
  'Tuna (canned)': { fiber: 0, vitaminA: 17, vitaminC: 0, vitaminD: 1.7, vitaminE: 0.85, vitaminK: 0, vitaminB1: 0.03, vitaminB2: 0.12, vitaminB3: 13.3, vitaminB6: 0.35, vitaminB9: 4, vitaminB12: 2.2, calcium: 11, iron: 1.3, magnesium: 27, zinc: 0.6, potassium: 237, sodium: 247, phosphorus: 217, selenium: 80.4 },
  'Greek yogurt (plain)': { fiber: 0, vitaminA: 27, vitaminC: 0.5, vitaminD: 0, vitaminE: 0.01, vitaminK: 0, vitaminB1: 0.02, vitaminB2: 0.28, vitaminB3: 0.21, vitaminB6: 0.06, vitaminB9: 7, vitaminB12: 0.75, calcium: 110, iron: 0.1, magnesium: 11, zinc: 0.5, potassium: 141, sodium: 36, phosphorus: 135, selenium: 9.7 },
  'Cottage cheese': { fiber: 0, vitaminA: 37, vitaminC: 0, vitaminD: 0, vitaminE: 0.08, vitaminK: 0, vitaminB1: 0.03, vitaminB2: 0.16, vitaminB3: 0.1, vitaminB6: 0.05, vitaminB9: 12, vitaminB12: 0.43, calcium: 83, iron: 0.1, magnesium: 8, zinc: 0.4, potassium: 104, sodium: 364, phosphorus: 159, selenium: 9.7 },
  'Whey protein (scoop, 30g)': { fiber: 0, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0, vitaminK: 0, vitaminB1: 0.08, vitaminB2: 0.35, vitaminB3: 0.3, vitaminB6: 0.12, vitaminB9: 15, vitaminB12: 2.5, calcium: 430, iron: 1.5, magnesium: 80, zinc: 2.5, potassium: 550, sodium: 450, phosphorus: 380, selenium: 22 },
  'Beef (ground, 90/10)': { fiber: 0, vitaminA: 0, vitaminC: 0, vitaminD: 0.1, vitaminE: 0.15, vitaminK: 1.5, vitaminB1: 0.05, vitaminB2: 0.17, vitaminB3: 5.4, vitaminB6: 0.38, vitaminB9: 8, vitaminB12: 2.1, calcium: 15, iron: 2.2, magnesium: 18, zinc: 4.5, potassium: 270, sodium: 66, phosphorus: 185, selenium: 19 },
  'Beef (lean)': { fiber: 0, vitaminA: 0, vitaminC: 0, vitaminD: 0.1, vitaminE: 0.18, vitaminK: 1.6, vitaminB1: 0.08, vitaminB2: 0.2, vitaminB3: 6.2, vitaminB6: 0.45, vitaminB9: 8, vitaminB12: 2.5, calcium: 12, iron: 2.6, magnesium: 21, zinc: 4.8, potassium: 315, sodium: 60, phosphorus: 205, selenium: 24 },
  'Salmon': { fiber: 0, vitaminA: 12, vitaminC: 0, vitaminD: 11, vitaminE: 3.55, vitaminK: 0.1, vitaminB1: 0.23, vitaminB2: 0.39, vitaminB3: 8.7, vitaminB6: 0.94, vitaminB9: 25, vitaminB12: 3.2, calcium: 12, iron: 0.5, magnesium: 27, zinc: 0.6, potassium: 384, sodium: 59, phosphorus: 240, selenium: 36.5 },
  'Shrimp': { fiber: 0, vitaminA: 44, vitaminC: 2, vitaminD: 0, vitaminE: 1.32, vitaminK: 0.3, vitaminB1: 0.02, vitaminB2: 0.02, vitaminB3: 2.6, vitaminB6: 0.16, vitaminB9: 19, vitaminB12: 1.1, calcium: 70, iron: 0.5, magnesium: 39, zinc: 1.3, potassium: 259, sodium: 111, phosphorus: 237, selenium: 38 },

  // ── Glucides ──
  'Khobz (Moroccan bread)': { fiber: 3.5, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0.25, vitaminK: 0.3, vitaminB1: 0.18, vitaminB2: 0.08, vitaminB3: 1.8, vitaminB6: 0.08, vitaminB9: 28, vitaminB12: 0, calcium: 40, iron: 2.5, magnesium: 30, zinc: 1.0, potassium: 130, sodium: 480, phosphorus: 115, selenium: 20 },
  'White rice (cooked)': { fiber: 0.4, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0.04, vitaminK: 0, vitaminB1: 0.02, vitaminB2: 0.01, vitaminB3: 0.4, vitaminB6: 0.09, vitaminB9: 3, vitaminB12: 0, calcium: 10, iron: 0.2, magnesium: 12, zinc: 0.5, potassium: 35, sodium: 1, phosphorus: 43, selenium: 7.5 },
  'Potato': { fiber: 2.2, vitaminA: 0, vitaminC: 20, vitaminD: 0, vitaminE: 0.01, vitaminK: 2.0, vitaminB1: 0.08, vitaminB2: 0.03, vitaminB3: 1.05, vitaminB6: 0.3, vitaminB9: 16, vitaminB12: 0, calcium: 12, iron: 0.8, magnesium: 23, zinc: 0.3, potassium: 425, sodium: 6, phosphorus: 57, selenium: 0.3 },
  'Bulgur (cooked)': { fiber: 4.5, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0.01, vitaminK: 0.5, vitaminB1: 0.06, vitaminB2: 0.03, vitaminB3: 1.0, vitaminB6: 0.08, vitaminB9: 18, vitaminB12: 0, calcium: 10, iron: 1.0, magnesium: 22, zinc: 0.6, potassium: 68, sodium: 5, phosphorus: 40, selenium: 0.6 },
  'Oats (dry)': { fiber: 10.6, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0.42, vitaminK: 2.0, vitaminB1: 0.76, vitaminB2: 0.14, vitaminB3: 0.96, vitaminB6: 0.12, vitaminB9: 56, vitaminB12: 0, calcium: 54, iron: 4.7, magnesium: 177, zinc: 4.0, potassium: 429, sodium: 2, phosphorus: 523, selenium: 28.9 },
  'Sweet potato': { fiber: 3.0, vitaminA: 709, vitaminC: 2.4, vitaminD: 0, vitaminE: 0.26, vitaminK: 1.8, vitaminB1: 0.08, vitaminB2: 0.06, vitaminB3: 0.56, vitaminB6: 0.21, vitaminB9: 11, vitaminB12: 0, calcium: 30, iron: 0.6, magnesium: 25, zinc: 0.3, potassium: 337, sodium: 55, phosphorus: 47, selenium: 0.6 },
  'Brown rice (cooked)': { fiber: 1.8, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0.17, vitaminK: 0.6, vitaminB1: 0.1, vitaminB2: 0.03, vitaminB3: 1.53, vitaminB6: 0.15, vitaminB9: 4, vitaminB12: 0, calcium: 10, iron: 0.4, magnesium: 43, zinc: 0.6, potassium: 43, sodium: 4, phosphorus: 83, selenium: 9.8 },
  'Whole wheat bread': { fiber: 6.8, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0.6, vitaminK: 7.8, vitaminB1: 0.39, vitaminB2: 0.16, vitaminB3: 4.4, vitaminB6: 0.22, vitaminB9: 44, vitaminB12: 0, calcium: 100, iron: 2.5, magnesium: 60, zinc: 1.5, potassium: 230, sodium: 400, phosphorus: 212, selenium: 26 },
  'Quinoa (cooked)': { fiber: 2.8, vitaminA: 1, vitaminC: 0, vitaminD: 0, vitaminE: 0.63, vitaminK: 0, vitaminB1: 0.11, vitaminB2: 0.11, vitaminB3: 0.41, vitaminB6: 0.12, vitaminB9: 42, vitaminB12: 0, calcium: 17, iron: 1.5, magnesium: 64, zinc: 1.1, potassium: 172, sodium: 7, phosphorus: 152, selenium: 2.8 },

  // ── Lipides ──
  'Olive oil': { fiber: 0, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 14.35, vitaminK: 60.2, vitaminB1: 0, vitaminB2: 0, vitaminB3: 0, vitaminB6: 0, vitaminB9: 0, vitaminB12: 0, calcium: 1, iron: 0.6, magnesium: 0, zinc: 0, potassium: 1, sodium: 2, phosphorus: 0, selenium: 0 },
  'Peanuts': { fiber: 8.5, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 8.33, vitaminK: 0, vitaminB1: 0.64, vitaminB2: 0.14, vitaminB3: 12.07, vitaminB6: 0.35, vitaminB9: 240, vitaminB12: 0, calcium: 92, iron: 4.6, magnesium: 168, zinc: 3.3, potassium: 705, sodium: 18, phosphorus: 376, selenium: 7.2 },
  'Peanut butter': { fiber: 6.0, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 9.0, vitaminK: 0.3, vitaminB1: 0.15, vitaminB2: 0.19, vitaminB3: 13.1, vitaminB6: 0.44, vitaminB9: 87, vitaminB12: 0, calcium: 43, iron: 1.9, magnesium: 154, zinc: 2.9, potassium: 649, sodium: 400, phosphorus: 358, selenium: 4.1 },
  'Almonds': { fiber: 12.5, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 25.63, vitaminK: 0, vitaminB1: 0.21, vitaminB2: 1.14, vitaminB3: 3.62, vitaminB6: 0.14, vitaminB9: 44, vitaminB12: 0, calcium: 269, iron: 3.7, magnesium: 270, zinc: 3.1, potassium: 733, sodium: 1, phosphorus: 481, selenium: 4.1 },
  'Avocado': { fiber: 6.7, vitaminA: 7, vitaminC: 10, vitaminD: 0, vitaminE: 2.07, vitaminK: 21, vitaminB1: 0.07, vitaminB2: 0.13, vitaminB3: 1.74, vitaminB6: 0.26, vitaminB9: 81, vitaminB12: 0, calcium: 12, iron: 0.6, magnesium: 29, zinc: 0.6, potassium: 485, sodium: 7, phosphorus: 52, selenium: 0.4 },
  'Walnuts': { fiber: 6.7, vitaminA: 1, vitaminC: 1.3, vitaminD: 0, vitaminE: 0.7, vitaminK: 2.7, vitaminB1: 0.34, vitaminB2: 0.15, vitaminB3: 1.13, vitaminB6: 0.54, vitaminB9: 98, vitaminB12: 0, calcium: 98, iron: 2.9, magnesium: 158, zinc: 3.1, potassium: 441, sodium: 2, phosphorus: 346, selenium: 4.9 },

  // ── Légumes ──
  'Tomato': { fiber: 1.2, vitaminA: 42, vitaminC: 14, vitaminD: 0, vitaminE: 0.54, vitaminK: 7.9, vitaminB1: 0.04, vitaminB2: 0.02, vitaminB3: 0.59, vitaminB6: 0.08, vitaminB9: 15, vitaminB12: 0, calcium: 10, iron: 0.3, magnesium: 11, zinc: 0.2, potassium: 237, sodium: 5, phosphorus: 24, selenium: 0 },
  'Onion': { fiber: 1.7, vitaminA: 0, vitaminC: 7.4, vitaminD: 0, vitaminE: 0.02, vitaminK: 0.4, vitaminB1: 0.05, vitaminB2: 0.03, vitaminB3: 0.12, vitaminB6: 0.12, vitaminB9: 19, vitaminB12: 0, calcium: 23, iron: 0.2, magnesium: 10, zinc: 0.2, potassium: 146, sodium: 4, phosphorus: 29, selenium: 0.5 },
  'Carrots': { fiber: 2.8, vitaminA: 835, vitaminC: 5.9, vitaminD: 0, vitaminE: 0.66, vitaminK: 13.2, vitaminB1: 0.07, vitaminB2: 0.06, vitaminB3: 0.98, vitaminB6: 0.14, vitaminB9: 19, vitaminB12: 0, calcium: 33, iron: 0.3, magnesium: 12, zinc: 0.2, potassium: 320, sodium: 69, phosphorus: 35, selenium: 0.1 },
  'Cucumber': { fiber: 0.5, vitaminA: 5, vitaminC: 2.8, vitaminD: 0, vitaminE: 0.03, vitaminK: 16.4, vitaminB1: 0.03, vitaminB2: 0.03, vitaminB3: 0.1, vitaminB6: 0.04, vitaminB9: 7, vitaminB12: 0, calcium: 16, iron: 0.3, magnesium: 13, zinc: 0.2, potassium: 147, sodium: 2, phosphorus: 24, selenium: 0.3 },
  'Bell pepper': { fiber: 2.1, vitaminA: 157, vitaminC: 128, vitaminD: 0, vitaminE: 1.58, vitaminK: 4.9, vitaminB1: 0.05, vitaminB2: 0.09, vitaminB3: 0.98, vitaminB6: 0.29, vitaminB9: 46, vitaminB12: 0, calcium: 7, iron: 0.4, magnesium: 10, zinc: 0.3, potassium: 211, sodium: 4, phosphorus: 26, selenium: 0.1 },
  'Zucchini': { fiber: 1.0, vitaminA: 10, vitaminC: 18, vitaminD: 0, vitaminE: 0.12, vitaminK: 4.3, vitaminB1: 0.05, vitaminB2: 0.09, vitaminB3: 0.45, vitaminB6: 0.16, vitaminB9: 24, vitaminB12: 0, calcium: 16, iron: 0.4, magnesium: 18, zinc: 0.3, potassium: 261, sodium: 8, phosphorus: 38, selenium: 0.2 },
  'Spinach': { fiber: 2.2, vitaminA: 469, vitaminC: 28, vitaminD: 0, vitaminE: 2.03, vitaminK: 483, vitaminB1: 0.08, vitaminB2: 0.19, vitaminB3: 0.72, vitaminB6: 0.2, vitaminB9: 194, vitaminB12: 0, calcium: 99, iron: 2.7, magnesium: 79, zinc: 0.5, potassium: 558, sodium: 79, phosphorus: 49, selenium: 1 },
  'Broccoli': { fiber: 2.6, vitaminA: 31, vitaminC: 89, vitaminD: 0, vitaminE: 0.78, vitaminK: 102, vitaminB1: 0.07, vitaminB2: 0.12, vitaminB3: 0.64, vitaminB6: 0.18, vitaminB9: 63, vitaminB12: 0, calcium: 47, iron: 0.7, magnesium: 21, zinc: 0.4, potassium: 316, sodium: 33, phosphorus: 66, selenium: 2.5 },
  'Mushroom': { fiber: 1.0, vitaminA: 0, vitaminC: 2.1, vitaminD: 0.2, vitaminE: 0.01, vitaminK: 0, vitaminB1: 0.08, vitaminB2: 0.4, vitaminB3: 3.61, vitaminB6: 0.1, vitaminB9: 17, vitaminB12: 0.04, calcium: 3, iron: 0.5, magnesium: 9, zinc: 0.5, potassium: 318, sodium: 5, phosphorus: 86, selenium: 9.3 },
  'Asparagus': { fiber: 2.1, vitaminA: 38, vitaminC: 5.6, vitaminD: 0, vitaminE: 1.13, vitaminK: 41.6, vitaminB1: 0.14, vitaminB2: 0.14, vitaminB3: 0.98, vitaminB6: 0.09, vitaminB9: 52, vitaminB12: 0, calcium: 24, iron: 2.1, magnesium: 14, zinc: 0.5, potassium: 202, sodium: 2, phosphorus: 52, selenium: 2.3 },

  // ── Fruits ──
  'Banana': { fiber: 2.6, vitaminA: 3, vitaminC: 8.7, vitaminD: 0, vitaminE: 0.1, vitaminK: 0.5, vitaminB1: 0.03, vitaminB2: 0.07, vitaminB3: 0.67, vitaminB6: 0.37, vitaminB9: 20, vitaminB12: 0, calcium: 5, iron: 0.3, magnesium: 27, zinc: 0.2, potassium: 358, sodium: 1, phosphorus: 22, selenium: 1 },
  'Orange': { fiber: 2.4, vitaminA: 11, vitaminC: 53, vitaminD: 0, vitaminE: 0.18, vitaminK: 0, vitaminB1: 0.09, vitaminB2: 0.04, vitaminB3: 0.28, vitaminB6: 0.06, vitaminB9: 30, vitaminB12: 0, calcium: 40, iron: 0.1, magnesium: 10, zinc: 0.1, potassium: 181, sodium: 0, phosphorus: 14, selenium: 0.5 },
  'Apple': { fiber: 2.4, vitaminA: 3, vitaminC: 4.6, vitaminD: 0, vitaminE: 0.18, vitaminK: 2.2, vitaminB1: 0.02, vitaminB2: 0.03, vitaminB3: 0.09, vitaminB6: 0.04, vitaminB9: 3, vitaminB12: 0, calcium: 6, iron: 0.1, magnesium: 5, zinc: 0.04, potassium: 107, sodium: 1, phosphorus: 11, selenium: 0 },
  'Dates': { fiber: 6.7, vitaminA: 0, vitaminC: 0, vitaminD: 0, vitaminE: 0.05, vitaminK: 2.7, vitaminB1: 0.05, vitaminB2: 0.06, vitaminB3: 1.61, vitaminB6: 0.25, vitaminB9: 15, vitaminB12: 0, calcium: 39, iron: 0.9, magnesium: 43, zinc: 0.4, potassium: 656, sodium: 1, phosphorus: 62, selenium: 1.9 },
  'Grapes': { fiber: 0.9, vitaminA: 3, vitaminC: 3.2, vitaminD: 0, vitaminE: 0.19, vitaminK: 14.6, vitaminB1: 0.07, vitaminB2: 0.07, vitaminB3: 0.19, vitaminB6: 0.09, vitaminB9: 2, vitaminB12: 0, calcium: 10, iron: 0.4, magnesium: 7, zinc: 0.1, potassium: 191, sodium: 2, phosphorus: 20, selenium: 0.1 },
  'Berries (mixed)': { fiber: 3.5, vitaminA: 3, vitaminC: 30, vitaminD: 0, vitaminE: 0.7, vitaminK: 18, vitaminB1: 0.03, vitaminB2: 0.04, vitaminB3: 0.4, vitaminB6: 0.05, vitaminB9: 14, vitaminB12: 0, calcium: 15, iron: 0.4, magnesium: 10, zinc: 0.2, potassium: 130, sodium: 2, phosphorus: 18, selenium: 0.3 },
  'Mango': { fiber: 1.6, vitaminA: 54, vitaminC: 36, vitaminD: 0, vitaminE: 0.9, vitaminK: 4.2, vitaminB1: 0.03, vitaminB2: 0.04, vitaminB3: 0.67, vitaminB6: 0.12, vitaminB9: 43, vitaminB12: 0, calcium: 11, iron: 0.2, magnesium: 10, zinc: 0.1, potassium: 168, sodium: 1, phosphorus: 14, selenium: 0.6 },

  // ── Laitier ──
  'Lben (Moroccan buttermilk)': { fiber: 0, vitaminA: 20, vitaminC: 1, vitaminD: 0, vitaminE: 0.03, vitaminK: 0.1, vitaminB1: 0.04, vitaminB2: 0.16, vitaminB3: 0.09, vitaminB6: 0.04, vitaminB9: 5, vitaminB12: 0.3, calcium: 110, iron: 0.1, magnesium: 10, zinc: 0.4, potassium: 140, sodium: 55, phosphorus: 89, selenium: 2.2 },
  'Milk (whole)': { fiber: 0, vitaminA: 46, vitaminC: 0, vitaminD: 1.3, vitaminE: 0.07, vitaminK: 0.3, vitaminB1: 0.05, vitaminB2: 0.17, vitaminB3: 0.09, vitaminB6: 0.04, vitaminB9: 5, vitaminB12: 0.45, calcium: 113, iron: 0.03, magnesium: 10, zinc: 0.4, potassium: 132, sodium: 43, phosphorus: 84, selenium: 3.7 },
  'Cheese (cheddar)': { fiber: 0, vitaminA: 265, vitaminC: 0, vitaminD: 0.6, vitaminE: 0.71, vitaminK: 2.8, vitaminB1: 0.03, vitaminB2: 0.43, vitaminB3: 0.06, vitaminB6: 0.07, vitaminB9: 27, vitaminB12: 0.83, calcium: 721, iron: 0.7, magnesium: 28, zinc: 3.1, potassium: 98, sodium: 621, phosphorus: 512, selenium: 13.9 },
  'Mozzarella': { fiber: 0, vitaminA: 179, vitaminC: 0, vitaminD: 0.4, vitaminE: 0.19, vitaminK: 2.3, vitaminB1: 0.03, vitaminB2: 0.28, vitaminB3: 0.1, vitaminB6: 0.04, vitaminB9: 7, vitaminB12: 1.2, calcium: 505, iron: 0.4, magnesium: 20, zinc: 2.9, potassium: 76, sodium: 627, phosphorus: 354, selenium: 17 },
};

export const FOOD_MICRO_PROFILES = { ...BASE_MICRO_PROFILES, ...EXTRA_FOOD_MICRO_PROFILES };

// Units match BASE_RDA in micronutrients.js for every vitamin/mineral key.
const UNIT_MAP = {
  vitaminA: 'µg', vitaminC: 'mg', vitaminD: 'µg', vitaminE: 'mg', vitaminK: 'µg',
  vitaminB1: 'mg', vitaminB2: 'mg', vitaminB3: 'mg', vitaminB6: 'mg', vitaminB9: 'µg', vitaminB12: 'µg',
  calcium: 'mg', iron: 'mg', magnesium: 'mg', zinc: 'mg', potassium: 'mg', sodium: 'mg',
  phosphorus: 'mg', selenium: 'µg',
};

export function getFoodFiber(foodName) {
  return FOOD_MICRO_PROFILES[foodName]?.fiber ?? null;
}

// Scales a food's per-100g profile (plus optional brand overrides) to an actual
// portion, returning the same {value, unit} shape as OpenFoodFacts scans.
export function getFoodMicros(foodName, grams, microOverrides = null) {
  const base = FOOD_MICRO_PROFILES[foodName];
  if (!base && !microOverrides) return null;
  const profile = microOverrides ? { ...(base || {}), ...microOverrides } : base;
  const factor = (Number(grams) || 0) / 100;
  const out = {};
  for (const [key, unit] of Object.entries(UNIT_MAP)) {
    const v = profile[key];
    if (v != null) out[key] = { value: Math.round(v * factor * 100) / 100, unit };
  }
  return out;
}
