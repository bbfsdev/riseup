#!/usr/bin/env python3
from flask import Flask, jsonify, request, send_from_directory
import json, os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')
RAW_DIR  = os.path.join(DATA_DIR, 'raw')
TX_FILE  = os.path.join(DATA_DIR, 'transactions.json')

os.makedirs(RAW_DIR, exist_ok=True)

app = Flask(__name__)

# ── Data helpers ──────────────────────────────────────────────────────────────

def load():
    if not os.path.exists(TX_FILE):
        return []
    with open(TX_FILE, encoding='utf-8') as f:
        return json.load(f)

def save(txs):
    txs.sort(key=lambda t: (t['budget_month'], t['transaction_date']))
    with open(TX_FILE, 'w', encoding='utf-8') as f:
        json.dump(txs, f, ensure_ascii=False, indent=2)

def extract_transaction(t, budget_date, etype, is_excluded=False):
    is_income = t.get('isIncome', False)
    raw = t.get('incomeAmount') if is_income else t.get('billingAmount')
    amount = (abs(raw) if is_income else -abs(raw)) if raw is not None else None
    tracking = t.get('trackingCategory')
    return {
        'transaction_id':        t.get('transactionId'),
        'budget_month':          t.get('transactionBudgetDate', budget_date),
        'transaction_date':      t.get('transactionDate', ''),
        'business_name':         t.get('businessName', ''),
        'amount':                amount,
        'is_income':             is_income,
        'category':              t.get('expense', ''),
        'tracking_category':     tracking.get('name', '') if isinstance(tracking, dict) else '',
        'envelope_type':         etype,
        'source':                t.get('source', ''),
        'account':               t.get('accountNumberPiiValue', ''),
        'is_installment':        t.get('isInstallment', False),
        'payment_number':        t.get('paymentNumber'),
        'total_payments':        t.get('totalNumberOfPayments'),
        'is_postponed':          t.get('isPostponed', False),
        'is_deleted':            t.get('deleted', False),
        'is_excluded':           is_excluded,
        'exclude_reason':        t.get('excludeReason') or '',
        'is_split':              bool(t.get('splitFrom')),
        'split_from':            t.get('splitFrom') or '',
        'split_order':           t.get('splitOrder'),
        'customer_comment':      t.get('customerComment') or '',
        'payment_app_addressee': t.get('paymentAppAddressee') or '',
        'expense_reason':        t.get('expenseReason') or '',
    }

def process(data):
    if not isinstance(data, list):
        data = [data]
    seen, result = set(), []
    for budget in data:
        budget_date = budget.get('budgetDate', '')
        # Regular envelopes
        for envelope in budget.get('envelopes', []):
            etype = envelope.get('type', '')
            for t in envelope.get('actuals', []):
                tid = t.get('transactionId')
                if not tid or tid in seen:
                    continue
                seen.add(tid)
                result.append(extract_transaction(t, budget_date, etype))
        # Excluded transactions (manually excluded in riseup)
        for t in budget.get('excluded', []):
            tid = t.get('transactionId')
            if not tid or tid in seen:
                continue
            seen.add(tid)
            result.append(extract_transaction(t, budget_date, 'excluded', is_excluded=True))
    return result

def merge(existing, new_txs):
    index = {t['transaction_id']: i for i, t in enumerate(existing)}
    added = 0
    for t in new_txs:
        if t['transaction_id'] in index:
            existing[index[t['transaction_id']]] = t   # overwrite
        else:
            existing.append(t)
            index[t['transaction_id']] = len(existing) - 1
            added += 1
    return added

# ── Routes ────────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return send_from_directory(BASE_DIR, 'index.html')

@app.route('/components/<path:p>')
def components(p):
    return send_from_directory(os.path.join(BASE_DIR, 'components'), p)

@app.route('/utils/<path:p>')
def utils(p):
    return send_from_directory(os.path.join(BASE_DIR, 'utils'), p)

@app.route('/<path:p>')
def static_files(p):
    return send_from_directory(BASE_DIR, p)

@app.route('/api/transactions')
def get_transactions():
    return jsonify(load())

@app.route('/api/import', methods=['POST'])
def import_file():
    if 'file' not in request.files:
        return jsonify({'error': 'No file'}), 400
    try:
        data = json.load(request.files['file'])
    except Exception as e:
        return jsonify({'error': str(e)}), 400
    items = data if isinstance(data, list) else [data]
    if items:
        month = items[-1].get('budgetDate', 'unknown')
        with open(os.path.join(RAW_DIR, f'{month}.json'), 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
    new_txs  = process(data)
    existing = load()
    added    = merge(existing, new_txs)
    save(existing)
    return jsonify({'added': added, 'total': len(existing)})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=9898, debug=True)
