"""Deterministic allocation of received rent and separately tracked utilities."""
from decimal import Decimal, ROUND_HALF_UP

CENT = Decimal('0.01')
ZERO = Decimal('0.00')


def cents(value):
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def allocate_received(received, charge_total, tenant_utilities):
    """Allocate a cumulative payment proportionally, keeping rounding on rent."""
    received, charge_total, tenant_utilities = map(cents, (received, charge_total, tenant_utilities))
    if received < ZERO or charge_total < ZERO or tenant_utilities < ZERO:
        raise ValueError('Los importes no pueden ser negativos')
    if received > charge_total or tenant_utilities > charge_total:
        raise ValueError('Los importes superan la mensualidad')
    utility = cents(received * tenant_utilities / charge_total) if charge_total else ZERO
    return {'utility': utility, 'owner_gross': received - utility}


def owner_deduction(total, ownership_percentage, deducted=ZERO):
    total, percentage, deducted = map(Decimal, (total, ownership_percentage, deducted))
    if total < ZERO or not ZERO <= percentage <= 100 or deducted < ZERO:
        raise ValueError('Datos de deducción inválidos')
    return max(ZERO, cents(total * percentage / 100) - deducted)
