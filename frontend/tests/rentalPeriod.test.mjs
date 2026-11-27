import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { rentalPeriod, rentalDueDate } from '../src/lib/rentalPeriod.js';

test('anniversary periods retain day 31 after February and omit months outside contract', () => {
  const contract = { billing_cycle:'anniversary', start_date:'2026-01-31', end_date:'2027-01-30', payment_day:10 };
  assert.deepEqual(rentalPeriod(contract,2026,2),{start:'2026-02-28',end:'2026-03-30'});
  assert.deepEqual(rentalPeriod(contract,2026,3),{start:'2026-03-31',end:'2026-04-29'});
  assert.equal(rentalPeriod(contract,2027,1),null);
  assert.equal(rentalDueDate(contract,2026,2),'2026-02-28');
});

test('calendar labels and due date respect partial first month and leap year', () => {
  const contract = {billing_cycle:'calendar',start_date:'2024-02-15',end_date:'2025-02-14',payment_day:10};
  assert.deepEqual(rentalPeriod(contract,2024,2),{start:'2024-02-15',end:'2024-02-29'});
  assert.equal(rentalDueDate(contract,2024,2),'2024-02-15');
});
