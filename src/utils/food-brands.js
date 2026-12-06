// Brand & preparation variants for everyday foods in FOOD_DB, so one food
// (e.g. oats, Perly, sardines, tuna, yogurt, cheese) can match real labels
// sold in Morocco and internationally.
// Each variant: { brand, protein, carbs, fat, fiber?, kcal, servings?, micros?, source }
export const FOOD_BRAND_VARIANTS = {
  'Oats (dry)': [
    { brand: 'Quaker Oats (Flocons d’avoine)', protein: 11.0, carbs: 60.0, fat: 8.0, fiber: 9.0, kcal: 374, servings: [{ label: 'bol (50 g)', grams: 50 }, { label: 'cup', grams: 81 }], source: 'Étiquette marque' },
    { brand: 'Kölln (Flocons d’avoine complets)', protein: 13.5, carbs: 58.7, fat: 7.0, fiber: 10.0, kcal: 372, servings: [{ label: 'bol (50 g)', grams: 50 }, { label: 'cup', grams: 81 }], source: 'Étiquette marque' },
    { brand: 'Crownfield / BIM / Marjane (Flocons d’avoine)', protein: 13.2, carbs: 59.5, fat: 6.9, fiber: 10.6, kcal: 374, servings: [{ label: 'bol (50 g)', grams: 50 }, { label: 'cup', grams: 81 }], source: 'Étiquette marque' },
    { brand: 'Bjorg (Flocons d’avoine bio)', protein: 12.6, carbs: 56.0, fat: 7.2, fiber: 10.5, kcal: 360, servings: [{ label: 'bol (50 g)', grams: 50 }, { label: 'cup', grams: 81 }], source: 'Étiquette marque' },
  ],
  'Perly (Fromage frais)': [
    { brand: 'Perly Sucré (Classique)', protein: 6.5, carbs: 10.5, fat: 4.5, fiber: 0, kcal: 108, servings: [{ label: 'pot', grams: 100 }], source: 'Étiquette marque' },
    { brand: 'Perly Nature 0 % (Sans sucre)', protein: 8.5, carbs: 4.2, fat: 0.2, fiber: 0, kcal: 53, servings: [{ label: 'pot', grams: 100 }], source: 'Étiquette marque' },
  ],
  'Raib / Raibi (Lait fermenté)': [
    { brand: 'Raibi Jamila (Grenadine)', protein: 2.8, carbs: 14.2, fat: 1.4, fiber: 0, kcal: 81, servings: [{ label: 'pot', grams: 165 }], source: 'Étiquette marque' },
    { brand: 'Jaouda Raïb (Vanille)', protein: 3.1, carbs: 12.8, fat: 1.6, fiber: 0, kcal: 78, servings: [{ label: 'pot', grams: 165 }], source: 'Étiquette marque' },
    { brand: 'Centrale Raïb', protein: 3.0, carbs: 13.0, fat: 1.5, fiber: 0, kcal: 78, servings: [{ label: 'pot', grams: 165 }], source: 'Étiquette marque' },
  ],
  'Yaourt nature (Centrale / Jaouda / Danone)': [
    { brand: 'Danone Assil Nature', protein: 4.0, carbs: 5.5, fat: 3.0, fiber: 0, kcal: 65, servings: [{ label: 'pot', grams: 110 }], source: 'Étiquette marque' },
    { brand: 'Centrale Velouté Nature', protein: 3.8, carbs: 5.2, fat: 2.8, fiber: 0, kcal: 61, servings: [{ label: 'pot', grams: 110 }], source: 'Étiquette marque' },
    { brand: 'Jaouda Nature 0 %', protein: 4.2, carbs: 4.8, fat: 0.1, fiber: 0, kcal: 37, servings: [{ label: 'pot', grams: 110 }], source: 'Étiquette marque' },
    { brand: 'Danone Activia Nature', protein: 4.1, carbs: 5.4, fat: 3.2, fiber: 0, kcal: 67, servings: [{ label: 'pot', grams: 125 }], source: 'Étiquette marque' },
  ],
  'Greek yogurt (plain)': [
    { brand: 'Yaourt grec 0 % MG (Fage / Danone)', protein: 10.3, carbs: 3.6, fat: 0.2, fiber: 0, kcal: 57, servings: [{ label: 'pot', grams: 150 }, { label: 'cup', grams: 245 }], source: 'Étiquette marque' },
    { brand: 'Yaourt grec 2 % MG', protein: 9.8, carbs: 3.8, fat: 2.0, fiber: 0, kcal: 72, servings: [{ label: 'pot', grams: 150 }, { label: 'cup', grams: 245 }], source: 'Étiquette marque' },
    { brand: 'Yaourt grec 10 % MG (Entier)', protein: 5.7, carbs: 4.0, fat: 10.0, fiber: 0, kcal: 129, servings: [{ label: 'pot', grams: 150 }, { label: 'cup', grams: 245 }], source: 'Étiquette marque' },
  ],
  'Skyr nature': [
    { brand: 'Skyr 0 % Nature (Marjane / Carrefour)', protein: 10.0, carbs: 4.0, fat: 0.2, fiber: 0, kcal: 58, servings: [{ label: 'pot', grams: 150 }], source: 'Étiquette marque' },
    { brand: 'Danone HiPRO Nature', protein: 10.0, carbs: 3.5, fat: 0.3, fiber: 0, kcal: 57, servings: [{ label: 'pot', grams: 160 }], source: 'Étiquette marque' },
  ],
  'Fromage fondu (La Vache Qui Rit / Kiri)': [
    { brand: 'La Vache Qui Rit (Classique)', protein: 11.0, carbs: 5.5, fat: 20.0, fiber: 0, kcal: 246, servings: [{ label: 'portion', grams: 15 }], source: 'Étiquette marque' },
    { brand: 'La Vache Qui Rit (Légère)', protein: 13.5, carbs: 6.0, fat: 9.0, fiber: 0, kcal: 159, servings: [{ label: 'portion', grams: 15 }], source: 'Étiquette marque' },
    { brand: 'Kiri (Classique)', protein: 9.5, carbs: 2.5, fat: 29.0, fiber: 0, kcal: 309, servings: [{ label: 'portion', grams: 18 }], source: 'Étiquette marque' },
    { brand: 'Cœur de Lait / Or Blanc', protein: 10.5, carbs: 5.0, fat: 19.5, fiber: 0, kcal: 238, servings: [{ label: 'portion', grams: 15 }], source: 'Étiquette marque' },
  ],
  'Jben (Fromage frais marocain)': [
    { brand: 'Jebli (Fromage frais)', protein: 11.5, carbs: 3.2, fat: 13.0, fiber: 0, kcal: 176, servings: [{ label: 'portion', grams: 50 }, { label: 'boîte', grams: 190 }], source: 'Étiquette marque' },
    { brand: 'Jben beldi (Artisanal)', protein: 13.0, carbs: 3.5, fat: 15.0, fiber: 0, kcal: 201, servings: [{ label: 'portion', grams: 50 }], source: 'CIQUAL / USDA' },
  ],
  'Lait demi-écrémé': [
    { brand: 'Centrale Danone UHT demi-écrémé', protein: 3.3, carbs: 4.8, fat: 1.5, fiber: 0, kcal: 46, servings: [{ label: 'verre', grams: 250 }], source: 'Étiquette marque' },
    { brand: 'Jaouda UHT demi-écrémé', protein: 3.2, carbs: 4.8, fat: 1.5, fiber: 0, kcal: 46, servings: [{ label: 'verre', grams: 250 }], source: 'Étiquette marque' },
    { brand: 'Chergui / Safilait (Jibal) demi-écrémé', protein: 3.3, carbs: 4.9, fat: 1.6, fiber: 0, kcal: 47, servings: [{ label: 'verre', grams: 250 }], source: 'Étiquette marque' },
  ],
  'Milk (whole)': [
    { brand: 'Centrale / Jaouda Lait entier', protein: 3.2, carbs: 4.7, fat: 3.5, fiber: 0, kcal: 63, servings: [{ label: 'verre', grams: 250 }, { label: 'cup', grams: 244 }], source: 'Étiquette marque' },
    { brand: 'Lait entier enrichi Vitamine D', protein: 3.2, carbs: 4.8, fat: 3.5, fiber: 0, kcal: 64, micros: { vitaminD: 1.5 }, servings: [{ label: 'verre', grams: 250 }], source: 'Étiquette marque' },
  ],
  'Lben (Moroccan buttermilk)': [
    { brand: 'Centrale / Jaouda Lben', protein: 3.0, carbs: 4.5, fat: 1.5, fiber: 0, kcal: 44, servings: [{ label: 'verre', grams: 250 }], source: 'Étiquette marque' },
    { brand: 'Lben beldi (Ferme)', protein: 3.3, carbs: 4.2, fat: 2.0, fiber: 0, kcal: 48, servings: [{ label: 'verre', grams: 250 }], source: 'CIQUAL / USDA' },
  ],
  'Sardines (canned)': [
    { brand: 'Sardines à l’huile végétale égouttées (Mario / Titus)', protein: 24.0, carbs: 0, fat: 11.5, fiber: 0, kcal: 200, micros: { vitaminE: 3.2 }, servings: [{ label: 'boîte (égouttée)', grams: 85 }], source: 'Étiquette marque' },
    { brand: 'Sardines à l’huile d’olive égouttées (Anny / Isabel)', protein: 24.5, carbs: 0, fat: 11.0, fiber: 0, kcal: 197, micros: { vitaminE: 3.8 }, servings: [{ label: 'boîte (égouttée)', grams: 85 }], source: 'Étiquette marque' },
    { brand: 'Sardines à la sauce tomate', protein: 19.5, carbs: 2.5, fat: 9.0, fiber: 0.4, kcal: 169, micros: { vitaminC: 4, sodium: 420 }, servings: [{ label: 'boîte', grams: 125 }], source: 'Étiquette marque' },
    { brand: 'Sardines au naturel', protein: 22.0, carbs: 0, fat: 6.5, fiber: 0, kcal: 147, micros: { sodium: 380 }, servings: [{ label: 'boîte (égouttée)', grams: 90 }], source: 'CIQUAL / USDA' },
  ],
  'Tuna (canned)': [
    { brand: 'Thon au naturel (Isabel / Mario / Joly)', protein: 25.5, carbs: 0, fat: 0.9, fiber: 0, kcal: 110, servings: [{ label: 'boîte (égouttée)', grams: 56 }, { label: 'grande boîte', grams: 112 }], source: 'Étiquette marque' },
    { brand: 'Thon à l’huile végétale égoutté (Tam / Mario)', protein: 25.0, carbs: 0, fat: 9.0, fiber: 0, kcal: 181, micros: { vitaminE: 2.2 }, servings: [{ label: 'boîte (égouttée)', grams: 56 }], source: 'Étiquette marque' },
    { brand: 'Thon à l’huile d’olive égoutté (Isabel)', protein: 25.5, carbs: 0, fat: 8.5, fiber: 0, kcal: 179, micros: { vitaminE: 2.5 }, servings: [{ label: 'boîte (égouttée)', grams: 56 }], source: 'Étiquette marque' },
    { brand: 'Thon à la tomate', protein: 19.0, carbs: 3.5, fat: 5.5, fiber: 0.5, kcal: 140, micros: { vitaminC: 5 }, servings: [{ label: 'boîte', grams: 80 }], source: 'Étiquette marque' },
  ],
  'Peanut butter': [
    { brand: '100 % cacahuètes (Sans sucre / Bio)', protein: 27.0, carbs: 12.0, fat: 51.0, fiber: 8.5, kcal: 615, micros: { sodium: 15 }, servings: [{ label: 'c.à.s', grams: 16 }], source: 'Étiquette marque' },
    { brand: 'Classique sucré (Skippy / BIM / Marjane)', protein: 24.0, carbs: 21.0, fat: 49.0, fiber: 6.0, kcal: 621, micros: { sodium: 420 }, servings: [{ label: 'c.à.s', grams: 16 }], source: 'Étiquette marque' },
  ],
  'Whey protein (scoop, 30g)': [
    { brand: 'Whey Concentrate (Optimum Nutrition / Myprotein ~78 %)', protein: 78.0, carbs: 8.0, fat: 6.0, fiber: 0, kcal: 398, servings: [{ label: 'scoop', grams: 30 }], source: 'Étiquette marque' },
    { brand: 'Whey Isolate (ISO100 / Native ~86 %)', protein: 86.0, carbs: 3.0, fat: 1.5, fiber: 0, kcal: 370, micros: { calcium: 480, sodium: 380 }, servings: [{ label: 'scoop', grams: 30 }], source: 'Étiquette marque' },
    { brand: 'Mass Gainer', protein: 22.0, carbs: 66.0, fat: 4.0, fiber: 2.0, kcal: 388, micros: { calcium: 180, sodium: 260 }, servings: [{ label: 'scoop (50 g)', grams: 50 }], source: 'Étiquette marque' },
  ],
  'Dinde fumée (Charcuterie)': [
    { brand: 'Koutoubia Blanc de dinde fumé', protein: 20.0, carbs: 1.8, fat: 2.2, fiber: 0, kcal: 107, servings: [{ label: 'tranche', grams: 25 }], source: 'Étiquette marque' },
    { brand: 'Dindy / Charcuterie dinde standard', protein: 18.5, carbs: 2.5, fat: 2.8, fiber: 0, kcal: 109, servings: [{ label: 'tranche', grams: 25 }], source: 'Étiquette marque' },
  ],
  'Pain de mie complet': [
    { brand: 'Pain de mie complet (BIM / Marjane)', protein: 9.2, carbs: 43.5, fat: 4.0, fiber: 6.0, kcal: 247, servings: [{ label: 'tranche', grams: 35 }], source: 'Étiquette marque' },
    { brand: 'Pain de mie complet sans sucres ajoutés (Harrys)', protein: 10.0, carbs: 40.5, fat: 3.5, fiber: 7.2, kcal: 234, servings: [{ label: 'tranche', grams: 37 }], source: 'Étiquette marque' },
  ],
  'Amlou (Amandes, argan & miel)': [
    { brand: 'Amlou aux amandes pur (Beldi)', protein: 13.5, carbs: 21.0, fat: 46.0, fiber: 6.5, kcal: 552, servings: [{ label: 'c.à.s', grams: 20 }], source: 'CIQUAL / USDA' },
    { brand: 'Amlou aux cacahuètes', protein: 16.0, carbs: 23.0, fat: 44.0, fiber: 5.5, kcal: 552, micros: { vitaminB3: 7.5, vitaminE: 16 }, servings: [{ label: 'c.à.s', grams: 20 }], source: 'CIQUAL / USDA' },
  ],
  'Chocolat noir 70 %+': [
    { brand: 'Chocolat noir 70 % (Lindt / Aiguebelle / Maruja)', protein: 7.8, carbs: 34.0, fat: 42.0, fiber: 10.5, kcal: 545, servings: [{ label: 'carré', grams: 10 }], source: 'Étiquette marque' },
    { brand: 'Chocolat noir 85 %', protein: 10.0, carbs: 19.0, fat: 48.0, fiber: 14.0, kcal: 548, micros: { iron: 13.5, magnesium: 260 }, servings: [{ label: 'carré', grams: 10 }], source: 'Étiquette marque' },
    { brand: 'Chocolat noir 90 %', protein: 11.0, carbs: 14.0, fat: 55.0, fiber: 15.0, kcal: 595, micros: { iron: 14.5, magnesium: 280 }, servings: [{ label: 'carré', grams: 10 }], source: 'Étiquette marque' },
  ],
  'Biscuit / Gâteau (Merendina, Bimo, Henry’s)': [
    { brand: 'Merendina (Bimo)', protein: 5.5, carbs: 58.0, fat: 22.0, fiber: 1.5, kcal: 452, servings: [{ label: 'pièce', grams: 40 }], source: 'Étiquette marque' },
    { brand: 'Henry’s (Bimo)', protein: 6.8, carbs: 72.0, fat: 14.0, fiber: 2.2, kcal: 441, servings: [{ label: 'paquet', grams: 45 }], source: 'Étiquette marque' },
    { brand: 'Golden / Prince (Chocolat)', protein: 6.2, carbs: 67.0, fat: 19.0, fiber: 2.5, kcal: 464, servings: [{ label: 'biscuit', grams: 20 }], source: 'Étiquette marque' },
  ],
  'Pasta (cooked)': [
    { brand: 'Pâtes blanches cuites (Dari / Tria / Barilla)', protein: 5.8, carbs: 25.0, fat: 0.9, fiber: 1.8, kcal: 131, servings: [{ label: 'assiette (200 g)', grams: 200 }, { label: 'cup', grams: 140 }], source: 'CIQUAL / USDA' },
    { brand: 'Pâtes complètes cuites', protein: 6.1, carbs: 24.0, fat: 1.3, fiber: 4.5, kcal: 132, micros: { magnesium: 38, iron: 1.2, phosphorus: 95 }, servings: [{ label: 'assiette (200 g)', grams: 200 }, { label: 'cup', grams: 140 }], source: 'CIQUAL / USDA' },
  ],
  'White rice (cooked)': [
    { brand: 'Riz blanc classique cuit (Cigala)', protein: 2.7, carbs: 28.0, fat: 0.3, fiber: 0.4, kcal: 130, servings: [{ label: 'bol (200 g)', grams: 200 }, { label: 'cup', grams: 158 }], source: 'CIQUAL / USDA' },
    { brand: 'Riz basmati cuit', protein: 3.1, carbs: 26.5, fat: 0.4, fiber: 0.6, kcal: 122, servings: [{ label: 'bol (200 g)', grams: 200 }, { label: 'cup', grams: 158 }], source: 'CIQUAL / USDA' },
    { brand: 'Riz étuvé jaune cuit', protein: 2.9, carbs: 27.0, fat: 0.4, fiber: 0.9, kcal: 123, micros: { vitaminB1: 0.1, vitaminB3: 1.4 }, servings: [{ label: 'bol (200 g)', grams: 200 }, { label: 'cup', grams: 158 }], source: 'CIQUAL / USDA' },
  ],
};
