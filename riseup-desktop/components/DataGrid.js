import { uniqueSorted, buildSummary, maxAbs as _maxAbs } from '../utils/calculations.js'
import { formatMonth } from '../utils/formatting.js'
import AmountDisplay from './AmountDisplay.js'

export default {
  props: ['transactions', 'selectedCell'],
  emits: ['select-cell'],

  components: { AmountDisplay },

  data() {
    return {
      expanded: { income: false, fixed: false, variable: false },
      trackingCollapsed: false,
    }
  },

  computed: {
    // Newest month first (rightmost in RTL)
    months() {
      return uniqueSorted(this.transactions.map(t => t.budget_month)).reverse()
    },

    currentMonth() {
      const now = new Date()
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    },

    summary() {
      return buildSummary(this.transactions, this.months)
    },

    fixedCategories() {
      return uniqueSorted(
        this.transactions.filter(t => t.envelope_type === 'fixed' && !t.is_income).map(t => t.category)
      )
    },

    trackingCategories() {
      return uniqueSorted(
        this.transactions.filter(t => t.tracking_category).map(t => t.tracking_category)
      )
    },

    incomeCategories() {
      return uniqueSorted(
        this.transactions.filter(t => t.is_income).map(t => t.category)
      )
    },

    maxFixed() {
      return _maxAbs(this.fixedCategories.flatMap(c => this.months.map(m => this.summary[m]?.byFixedCat[c] || 0)))
    },

    maxTracking() {
      return _maxAbs(this.trackingCategories.flatMap(c => this.months.map(m => this.summary[m]?.byTrackingCat[c] || 0)))
    },

    maxIncome() {
      return _maxAbs(this.incomeCategories.flatMap(c => this.months.map(m => this.summary[m]?.byIncomeCat[c] || 0)))
    },
  },

  methods: {
    fmtMonth: formatMonth,

    bar(amount, max) {
      return { width: Math.min(100, Math.abs(amount || 0) / max * 100) + '%' }
    },

    isSelected(key) {
      return this.selectedCell?.key === key
    },

    select(month, label, monthLabel, filter) {
      const key = `${month}:${label}`
      this.$emit('select-cell', { key, month, label, monthLabel, filter })
    },

    toggleExpand(section) {
      this.expanded[section] = !this.expanded[section]
    },
  },

  template: `
    <div class="grid-wrapper">
      <table class="data-grid">

        <thead>
          <tr>
            <th class="col-category"></th>
            <th v-for="m in months" :key="m" class="col-month">
              {{ fmtMonth(m) }}
              <span v-if="m === currentMonth" class="partial-badge">חלקי</span>
            </th>
          </tr>
        </thead>

        <tbody>

          <!-- ── INCOME ROW (expandable) ──────────────────────────────── -->
          <tr class="summary-row expandable-row" @click="toggleExpand('income')">
            <td class="col-category">
              <span class="toggle-icon">{{ expanded.income ? '▼' : '▶' }}</span>
              הכנסות
            </td>
            <td v-for="m in months" :key="m"
                class="cell"
                :class="{ selected: isSelected(m+':income-total') }"
                @click.stop="select(m, 'income-total', fmtMonth(m), t => t.is_income)">
              <span class="amount positive"><AmountDisplay :amount="summary[m]?.income" /></span>
            </td>
          </tr>

          <template v-if="expanded.income">
            <tr v-for="cat in incomeCategories" :key="'inc'+cat" class="sub-row">
              <td class="col-category sub-label">{{ cat }}</td>
              <td v-for="m in months" :key="m"
                  class="cell"
                  :class="{ selected: isSelected(m+':income-'+cat), empty: !(summary[m]?.byIncomeCat[cat]) }"
                  @click="summary[m]?.byIncomeCat[cat] && select(m, 'income-'+cat, fmtMonth(m), t => t.is_income && t.category === cat)">
                <template v-if="summary[m]?.byIncomeCat[cat]">
                  <span class="amount positive"><AmountDisplay :amount="summary[m].byIncomeCat[cat]" /></span>
                  <div class="bar bar-income" :style="bar(summary[m].byIncomeCat[cat], maxIncome)"></div>
                </template>
              </td>
            </tr>
          </template>

          <!-- ── FIXED EXPENSES ROW (expandable) ─────────────────────── -->
          <tr class="summary-row expandable-row" @click="toggleExpand('fixed')">
            <td class="col-category">
              <span class="toggle-icon">{{ expanded.fixed ? '▼' : '▶' }}</span>
              הוצאות קבועות
            </td>
            <td v-for="m in months" :key="m"
                class="cell"
                :class="{ selected: isSelected(m+':fixed-total') }"
                @click.stop="select(m, 'fixed-total', fmtMonth(m), t => t.envelope_type === 'fixed' && !t.is_income)">
              <span class="amount negative"><AmountDisplay :amount="summary[m]?.fixed" /></span>
            </td>
          </tr>

          <template v-if="expanded.fixed">
            <tr v-for="cat in fixedCategories" :key="'f'+cat" class="sub-row">
              <td class="col-category sub-label">{{ cat }}</td>
              <td v-for="m in months" :key="m"
                  class="cell"
                  :class="{ selected: isSelected(m+':fixed-'+cat), empty: !(summary[m]?.byFixedCat[cat]) }"
                  @click="summary[m]?.byFixedCat[cat] && select(m, 'fixed-'+cat, fmtMonth(m), t => t.envelope_type === 'fixed' && t.category === cat && !t.is_income)">
                <template v-if="summary[m]?.byFixedCat[cat]">
                  <span class="amount negative"><AmountDisplay :amount="summary[m].byFixedCat[cat]" /></span>
                  <div class="bar bar-expense" :style="bar(summary[m].byFixedCat[cat], maxFixed)"></div>
                </template>
              </td>
            </tr>
          </template>

          <!-- ── VARIABLE EXPENSES ROW (expandable) ──────────────────── -->
          <tr class="summary-row expandable-row" @click="toggleExpand('variable')">
            <td class="col-category">
              <span class="toggle-icon">{{ expanded.variable ? '▼' : '▶' }}</span>
              הוצאות משתנות
            </td>
            <td v-for="m in months" :key="m"
                class="cell"
                :class="{ selected: isSelected(m+':variable-total') }"
                @click.stop="select(m, 'variable-total', fmtMonth(m), t => t.envelope_type === 'variable' && !t.is_income)">
              <span class="amount negative"><AmountDisplay :amount="summary[m]?.variable" /></span>
            </td>
          </tr>

          <template v-if="expanded.variable">
            <tr class="sub-row">
              <td class="col-category sub-label">סה"כ</td>
              <td v-for="m in months" :key="m"
                  class="cell"
                  :class="{ selected: isSelected(m+':variable-all'), empty: !(summary[m]?.variable) }"
                  @click="summary[m]?.variable && select(m, 'variable-all', fmtMonth(m), t => t.envelope_type === 'variable' && !t.is_income)">
                <template v-if="summary[m]?.variable">
                  <span class="amount negative"><AmountDisplay :amount="summary[m].variable" /></span>
                  <div class="bar bar-expense"></div>
                </template>
              </td>
            </tr>
          </template>

          <!-- ── CASHFLOW ROW ─────────────────────────────────────────── -->
          <tr class="summary-row cashflow-row">
            <td class="col-category">תזרים</td>
            <td v-for="m in months" :key="m"
                class="cell"
                :class="{ selected: isSelected(m+':cashflow') }"
                @click="select(m, 'cashflow', fmtMonth(m), t => true)">
              <span class="amount" :class="(summary[m]?.cashflow || 0) >= 0 ? 'positive' : 'negative'">
                <AmountDisplay :amount="summary[m]?.cashflow" />
              </span>
            </td>
          </tr>

          <!-- ── TRACKING SECTION ────────────────────────────────────── -->
          <tr class="section-header" @click="trackingCollapsed = !trackingCollapsed">
            <td colspan="999">
              <span class="toggle-icon">{{ trackingCollapsed ? '▶' : '▼' }}</span>
              מעקב
            </td>
          </tr>

          <template v-if="!trackingCollapsed">
            <tr v-for="cat in trackingCategories" :key="'tr'+cat" class="data-row">
              <td class="col-category">{{ cat }}</td>
              <td v-for="m in months" :key="m"
                  class="cell"
                  :class="{ selected: isSelected(m+':track-'+cat), empty: !(summary[m]?.byTrackingCat[cat]) }"
                  @click="summary[m]?.byTrackingCat[cat] && select(m, 'track-'+cat, fmtMonth(m), t => t.tracking_category === cat)">
                <template v-if="summary[m]?.byTrackingCat[cat]">
                  <span class="amount" :class="(summary[m].byTrackingCat[cat]) < 0 ? 'negative' : 'positive'">
                    <AmountDisplay :amount="summary[m].byTrackingCat[cat]" />
                  </span>
                  <div class="bar bar-tracking" :style="bar(summary[m].byTrackingCat[cat], maxTracking)"></div>
                </template>
              </td>
            </tr>
          </template>

        </tbody>
      </table>
    </div>
  `
}
