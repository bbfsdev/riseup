export function sumAmount(transactions) {
  return transactions.reduce((sum, t) => sum + (t.amount || 0), 0)
}

export function uniqueSorted(arr) {
  return [...new Set(arr)].filter(Boolean).sort()
}

/**
 * Pre-compute all monthly aggregates in a single pass.
 * Returns: { [month]: { income, fixed, variable, tracking, cashflow,
 *                       byFixedCat, byTrackingCat, byIncomeCat } }
 */
export function buildSummary(transactions, months) {
  const s = {}
  for (const m of months) {
    s[m] = {
      income: 0, fixed: 0, variable: 0, tracking: 0,
      byFixedCat: {}, byTrackingCat: {}, byIncomeCat: {},
    }
  }
  for (const t of transactions) {
    const m = t.budget_month
    if (!s[m]) continue
    const amt = t.amount || 0
    if (t.is_income) {
      s[m].income += amt
      s[m].byIncomeCat[t.category] = (s[m].byIncomeCat[t.category] || 0) + amt
    } else if (t.envelope_type === 'fixed') {
      s[m].fixed += amt
      s[m].byFixedCat[t.category] = (s[m].byFixedCat[t.category] || 0) + amt
    } else if (t.envelope_type === 'variable') {
      s[m].variable += amt
    }
    if (t.tracking_category) {
      s[m].byTrackingCat[t.tracking_category] = (s[m].byTrackingCat[t.tracking_category] || 0) + amt
    }
    s[m].cashflow = s[m].income + s[m].fixed + s[m].variable
  }
  return s
}

export function maxAbs(values) {
  return Math.max(...values.map(Math.abs), 1)
}
