#!/usr/bin/env python3
import json
import csv
import sys
import glob
from pathlib import Path

def load_files(patterns):
    data = []
    for pattern in patterns:
        for path in glob.glob(pattern):
            with open(path) as f:
                content = json.load(f)
                if isinstance(content, list):
                    data.extend(content)
                else:
                    data.append(content)
    return data

def extract_transactions(data):
    seen = set()
    transactions = []

    for budget in data:
        budget_date = budget.get('budgetDate', '')
        for envelope in budget.get('envelopes', []):
            envelope_type = envelope.get('type', '')
            for actual in envelope.get('actuals', []):
                transaction_id = actual.get('transactionId')
                if transaction_id in seen:
                    continue
                seen.add(transaction_id)

                is_income = actual.get('isIncome', False)
                billing_amount = actual.get('billingAmount')
                income_amount = actual.get('incomeAmount')
                raw_amount = income_amount if is_income else billing_amount
                if raw_amount is not None:
                    amount = abs(raw_amount) if is_income else -abs(raw_amount)
                else:
                    amount = None

                tracking = actual.get('trackingCategory')
                tracking_name = tracking.get('name', '') if isinstance(tracking, dict) else ''

                transactions.append({
                    'budget_month':           actual.get('transactionBudgetDate', budget_date),
                    'transaction_date':       actual.get('transactionDate', ''),
                    'business_name':          actual.get('businessName', ''),
                    'amount':                 amount,
                    'is_income':              is_income,
                    'category':               actual.get('expense', ''),
                    'tracking_category':      tracking_name,
                    'envelope_type':          envelope_type,
                    'source':                 actual.get('source', ''),
                    'account':                actual.get('accountNumberPiiValue', ''),
                    'is_installment':         actual.get('isInstallment', False),
                    'payment_number':         actual.get('paymentNumber'),
                    'total_payments':         actual.get('totalNumberOfPayments'),
                    'is_postponed':           actual.get('isPostponed', False),
                    'is_deleted':             actual.get('deleted', False),
                    'is_split':               bool(actual.get('splitFrom')),
                    'customer_comment':       actual.get('customerComment', ''),
                    'payment_app_addressee':  actual.get('paymentAppAddressee', ''),
                    'expense_reason':         actual.get('expenseReason', ''),
                })

    transactions.sort(key=lambda t: (t['budget_month'], t['transaction_date']))
    return transactions

def output_filename(transactions):
    months = sorted(set(t['budget_month'] for t in transactions if t['budget_month']))
    if months:
        return f'transactions_{months[0]}_{months[-1]}.csv'
    return 'transactions.csv'

def write_csv(transactions, filename):
    fields = [
        'budget_month', 'transaction_date', 'business_name', 'amount',
        'is_income', 'category', 'tracking_category', 'envelope_type',
        'source', 'account', 'is_installment', 'payment_number', 'total_payments',
        'is_postponed', 'is_deleted', 'is_split', 'customer_comment',
        'payment_app_addressee', 'expense_reason',
    ]
    with open(filename, 'w', newline='', encoding='utf-8-sig') as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(transactions)
    print(f'Wrote {len(transactions)} transactions to {filename}')

if __name__ == '__main__':
    patterns = sys.argv[1:] if len(sys.argv) > 1 else ['*.json']
    data = load_files(patterns)
    if not data:
        print('No JSON files found.')
        sys.exit(1)
    transactions = extract_transactions(data)
    filename = output_filename(transactions)
    write_csv(transactions, filename)
