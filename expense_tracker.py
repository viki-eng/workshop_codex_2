import argparse
import csv
import sys
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path


DEFAULT_EXPENSES_FILE = Path("expenses.csv")
FIELDNAMES = ("date", "category", "description", "amount")


@dataclass(frozen=True)
class Expense:
    amount: Decimal
    category: str
    description: str
    date: date


def parse_amount(value: str) -> Decimal:
    try:
        amount = Decimal(value)
    except InvalidOperation as error:
        raise ValueError(f"Invalid amount: {value!r}") from error

    if amount <= 0:
        raise ValueError("Amount must be greater than zero")
    return amount


def parse_date(value: str) -> date:
    try:
        return date.fromisoformat(value)
    except ValueError as error:
        raise ValueError("Date must use YYYY-MM-DD format") from error


def format_amount(value: Decimal) -> str:
    if value == value.to_integral_value():
        return str(value.quantize(Decimal("1")))
    return format(value.normalize(), "f")


def format_indian_number(value: Decimal) -> str:
    plain_amount = format_amount(value)
    whole, dot, fraction = plain_amount.partition(".")

    if len(whole) > 3:
        last_three = whole[-3:]
        prefix = whole[:-3]
        groups = []
        while len(prefix) > 2:
            groups.insert(0, prefix[-2:])
            prefix = prefix[:-2]
        if prefix:
            groups.insert(0, prefix)
        whole = ",".join([*groups, last_three])

    return f"{whole}{dot}{fraction}"


def format_rupees(value: Decimal) -> str:
    return f"₹{format_indian_number(value)}"


def add_expense(path: Path, expense: Expense) -> None:
    file_exists = path.exists()
    with path.open("a", newline="", encoding="utf-8") as target:
        writer = csv.DictWriter(target, fieldnames=FIELDNAMES)
        if not file_exists:
            writer.writeheader()
        writer.writerow(
            {
                "date": expense.date.isoformat(),
                "category": expense.category.strip(),
                "description": expense.description.strip(),
                "amount": format_amount(expense.amount),
            }
        )


def load_expenses(path: Path) -> list[Expense]:
    if not path.exists():
        return []

    expenses = []
    with path.open(newline="", encoding="utf-8") as source:
        reader = csv.DictReader(source)
        for row in reader:
            expenses.append(
                Expense(
                    amount=Decimal(row["amount"]),
                    category=row.get("category", "Uncategorized") or "Uncategorized",
                    description=row["description"],
                    date=date.fromisoformat(row["date"]),
                )
            )
    return expenses


def total_spend(expenses: list[Expense]) -> Decimal:
    return sum((expense.amount for expense in expenses), Decimal("0"))


def category_totals(expenses: list[Expense]) -> dict[str, Decimal]:
    totals: dict[str, Decimal] = {}
    for expense in expenses:
        category = expense.category.strip() or "Uncategorized"
        totals[category] = totals.get(category, Decimal("0")) + expense.amount
    return dict(sorted(totals.items()))


def print_expenses(expenses: list[Expense]) -> None:
    if not expenses:
        print("No expenses found.")
        print(f"Total spend: {format_rupees(Decimal('0'))}")
        return

    print("Date        Category       Amount       Description")
    print("----------  -------------  -----------  -----------")
    for expense in expenses:
        print(
            f"{expense.date.isoformat():<10}  "
            f"{expense.category:<13.13}  "
            f"{format_rupees(expense.amount):>11}  "
            f"{expense.description}"
        )
    print(f"Total spend: {format_rupees(total_spend(expenses))}")
    print("Category totals:")
    for category, amount in category_totals(expenses).items():
        print(f"- {category}: {format_rupees(amount)}")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Track personal expenses.")
    parser.add_argument(
        "--file",
        default=DEFAULT_EXPENSES_FILE,
        type=Path,
        help="CSV file used to store expenses.",
    )

    subparsers = parser.add_subparsers(dest="command", required=True)

    add_parser = subparsers.add_parser("add", help="Add an expense.")
    add_parser.add_argument("amount", help="Expense amount.")
    add_parser.add_argument("description", help="Expense description.")
    add_parser.add_argument("date", help="Expense date in YYYY-MM-DD format.")
    add_parser.add_argument("category", nargs="?", default="Uncategorized", help="Expense category.")

    subparsers.add_parser("list", help="View expenses and total spend.")
    subparsers.add_parser("total", help="Show only the total spend.")
    return parser


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    parser = build_parser()
    args = parser.parse_args()

    if args.command == "add":
        try:
            expense = Expense(
                amount=parse_amount(args.amount),
                category=args.category.strip(),
                description=args.description.strip(),
                date=parse_date(args.date),
            )
        except ValueError as error:
            parser.error(str(error))

        if not expense.description:
            parser.error("Description cannot be blank")
        if not expense.category:
            parser.error("Category cannot be blank")

        add_expense(args.file, expense)
        print("Expense added.")
        return

    expenses = load_expenses(args.file)
    if args.command == "list":
        print_expenses(expenses)
    elif args.command == "total":
        print(f"Total spend: {format_rupees(total_spend(expenses))}")


if __name__ == "__main__":
    main()
