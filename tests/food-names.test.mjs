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
