import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frenchToFood } from '../src/utils/food-names.js';
import { lookupFood, estimateMacros } from '../src/utils/nutrition-db.js';

test('French food names find the right food (chantier 6)', () => {
  assert.equal(frenchToFood('Riz'), 'White rice (cooked)');
  assert.equal(frenchToFood('riz complet'), 'Brown rice (cooked)');
  assert.equal(frenchToFood('blanc de poulet grillé'), 'Chicken breast');
  assert.equal(frenchToFood('2 œufs'), 'Eggs');
  assert.equal(frenchToFood('pain complet'), 'Whole wheat bread');
  assert.equal(frenchToFood('pommes'), 'Apple', 'plural');
  assert.equal(frenchToFood('xyz'), null);
  assert.equal(lookupFood('Riz').name, 'White rice (cooked)');
  assert.ok(estimateMacros('lentilles', 100, 'g').kcal > 0);
  assert.equal(lookupFood('Chicken breast').name, 'Chicken breast', 'English names still work');
});

test('every French name points to a food that exists', async () => {
  const { FOOD_NAMES_FR } = await import('../src/utils/food-names.js');
  const { FOOD_DB } = await import('../src/utils/nutrition-db.js');
  const names = new Set(FOOD_DB.map((f) => f.name));
  const missing = [...new Set(FOOD_NAMES_FR.map(([, en]) => en))].filter((en) => !names.has(en));
  assert.deepEqual(missing, []);
});

test('Moroccan everyday foods resolve cleanly and FOOD_DB has no duplicates', async () => {
  const { FOOD_DB } = await import('../src/utils/nutrition-db.js');
  const names = FOOD_DB.map((f) => f.name);
  assert.equal(new Set(names).size, names.length, 'no duplicate food names in FOOD_DB');

  const queries = [
    ['perly', 'Perly (Fromage frais)'],
    ['jben', 'Jben (Fromage frais marocain)'],
    ['msemen', 'Msemen (Crêpe feuilletée)'],
    ['harira', 'Harira (Soupe marocaine)'],
    ['bissara', 'Bissara (Soupe de fèves)'],
    ['fromage rouge', 'Edam / Fromage rouge'],
    ['vache qui rit', 'Fromage fondu (La Vache Qui Rit / Kiri)'],
    ['amlou', 'Amlou (Amandes, argan & miel)'],
    ['merlan', 'Merlan (Poisson blanc)'],
    ['kefta', 'Kefta de bœuf'],
    ['raib', 'Raib / Raibi (Lait fermenté)'],
    ['tacos', 'Tacos marocain (Poulet)'],
    ['dinde fumee', 'Dinde fumée (Charcuterie)'],
    ['clementine', 'Clémentine / Mandarine'],
  ];
  for (const [q, expected] of queries) {
    const found = lookupFood(q);
    assert.ok(found, `expected food match for "${q}"`);
    assert.equal(found.name, expected);
    assert.ok(estimateMacros(q, 100, 'g').kcal > 0, `positive kcal for "${q}"`);
  }
});

test('100% of FOOD_DB has micronutrient profiles and brand variants resolve accurately', async () => {
  const { FOOD_DB } = await import('../src/utils/nutrition-db.js');
  const { getFoodMicros } = await import('../src/utils/food-micronutrients.js');
  const { FOOD_BRAND_VARIANTS } = await import('../src/utils/food-brands.js');

  const missingMicros = FOOD_DB.filter((f) => !getFoodMicros(f.name, 100)).map((f) => f.name);
  assert.deepEqual(missingMicros, [], 'every FOOD_DB food must have micronutrient data');

  const names = new Set(FOOD_DB.map((f) => f.name));
  for (const [foodName, list] of Object.entries(FOOD_BRAND_VARIANTS)) {
    assert.ok(names.has(foodName), `variant food exists in FOOD_DB: ${foodName}`);
    assert.ok(list.length > 0, `non-empty variants for ${foodName}`);
    for (const v of list) {
      assert.ok(v.brand && v.brand.trim().length > 0, `brand name set for ${foodName}`);
      assert.ok(v.kcal >= 0 && v.protein >= 0 && v.carbs >= 0 && v.fat >= 0, `valid macros for ${v.brand}`);
    }
  }

  const quaker = estimateMacros('Oats (dry)', 100, 'g', 'Quaker Oats (Flocons d’avoine)');
  const kolln = estimateMacros('Oats (dry)', 100, 'g', 'Kölln (Flocons d’avoine complets)');
  assert.notEqual(quaker.protein, kolln.protein);
  assert.equal(quaker.brand, 'Quaker Oats (Flocons d’avoine)');

  const perly0 = estimateMacros('Perly (Fromage frais)', 1, 'pot', 'Perly Nature 0 % (Sans sucre)');
  const perlySucre = estimateMacros('Perly (Fromage frais)', 1, 'pot', 'Perly Sucré (Classique)');
  assert.ok(perly0.kcal < perlySucre.kcal);

  assert.equal(estimateMacros('Whey protein (scoop, 30g)', 1, 'scoop').protein, 24);
  assert.ok(estimateMacros('flocons d’avoine', 80, 'g').micros.magnesium.value > 0);
  assert.ok(estimateMacros('msemen', 1, 'msemen').micros.iron.value > 0);
});
