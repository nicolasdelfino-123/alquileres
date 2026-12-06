import unittest
from decimal import Decimal
from app.services.utility_allocation_service import allocate_received, owner_deduction

D = Decimal

class UtilityAllocationTest(unittest.TestCase):
    def test_partial_and_full_payments_are_cumulative(self):
        first = allocate_received('50', '120', '20')
        second = allocate_received('75', '120', '20')
        full = allocate_received('120', '120', '20')
        self.assertEqual(first, {'utility': D('8.33'), 'owner_gross': D('41.67')})
        self.assertEqual(second, {'utility': D('12.50'), 'owner_gross': D('62.50')})
        self.assertEqual(full, {'utility': D('20.00'), 'owner_gross': D('100.00')})
        self.assertEqual((second['utility'] - first['utility']) + first['utility'], second['utility'])

    def test_empty_and_invalid_amounts(self):
        self.assertEqual(allocate_received('0', '0', '0')['utility'], D('0.00'))
        for values in [('1', '0', '0'), ('0', '10', '11'), ('-1', '10', '1')]:
            with self.assertRaises(ValueError): allocate_received(*values)

    def test_owner_deduction_not_repeated(self):
        self.assertEqual(owner_deduction('100', '60', '20'), D('40.00'))
        self.assertEqual(owner_deduction('100', '60', '60'), D('0.00'))
