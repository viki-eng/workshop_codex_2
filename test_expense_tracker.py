from datetime import date
from decimal import Decimal

import pytest

from expense_tracker import (
    Expense,
    add_expense,
    category_totals,
    format_rupees,
    load_expenses,
    parse_amount,
    parse_date,
    total_spend,
)


def test_add_load_and_total_expenses(tmp_path):
    expenses_file = tmp_path / "expenses.csv"

    add_expense(
        expenses_file,
        Expense(
            amount=Decimal("12.50"),
            category="Food",
            description="Lunch",
            date=date(2026, 6, 12),
        ),
    )
    add_expense(
        expenses_file,
        Expense(
            amount=Decimal("35"),
            category="Travel",
            description="Taxi",
            date=date(2026, 6, 13),
        ),
    )

    expenses = load_expenses(expenses_file)

    assert expenses == [
        Expense(Decimal("12.5"), "Food", "Lunch", date(2026, 6, 12)),
        Expense(Decimal("35"), "Travel", "Taxi", date(2026, 6, 13)),
    ]
    assert total_spend(expenses) == Decimal("47.5")
    assert category_totals(expenses) == {"Food": Decimal("12.5"), "Travel": Decimal("35")}


def test_load_missing_file_returns_empty_list(tmp_path):
    assert load_expenses(tmp_path / "missing.csv") == []


def test_parse_amount_rejects_invalid_values():
    with pytest.raises(ValueError):
        parse_amount("abc")

    with pytest.raises(ValueError):
        parse_amount("0")

    with pytest.raises(ValueError):
        parse_amount("-5")


def test_parse_date_requires_iso_format():
    assert parse_date("2026-06-12") == date(2026, 6, 12)

    with pytest.raises(ValueError):
        parse_date("12/06/2026")


def test_format_rupees_uses_indian_grouping():
    assert format_rupees(Decimal("100000")) == "₹1,00,000"
    assert format_rupees(Decimal("1234.5")) == "₹1,234.5"
