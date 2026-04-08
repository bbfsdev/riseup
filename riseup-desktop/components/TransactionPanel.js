import { formatDate } from '../utils/formatting.js'
import AmountDisplay from './AmountDisplay.js'

export default {
  props: ['cell', 'transactions', 'allTransactions'],
  emits: ['close'],
  components: { AmountDisplay },

  data() {
    return {
      expandedSplits: new Set(),  // set of split_from IDs currently expanded
    }
  },

  computed: {
    total() {
      return this.transactions.reduce((s, t) => s + (t.amount || 0), 0)
    },

    // Build a lookup of all split siblings from ALL transactions (across cells)
    allSiblings() {
      const map = {}  // splitFrom → [tx, ...]
      for (const t of (this.allTransactions || [])) {
        if (t.is_split && t.split_from) {
          if (!map[t.split_from]) map[t.split_from] = []
          map[t.split_from].push(t)
        }
      }
      return map
    },

    // Group transactions: split siblings are collapsed under their group
    grouped() {
      const seen  = new Set()  // splitFrom IDs already grouped
      const items = []

      for (const t of this.transactions) {
        if (t.is_split && t.split_from) {
          if (seen.has(t.split_from)) continue  // already added as group
          seen.add(t.split_from)
          const pieces = this.allSiblings[t.split_from] || [t]
          items.push({
            type: 'split-group',
            splitFrom: t.split_from,
            pieces,
            subtotal: pieces.reduce((s, p) => s + (p.amount || 0), 0),
          })
        } else {
          items.push({ type: 'single', tx: t })
        }
      }
      return items
    },
  },

  methods: {
    fmtDate: formatDate,

    toggleSplit(splitFrom) {
      const next = new Set(this.expandedSplits)
      next.has(splitFrom) ? next.delete(splitFrom) : next.add(splitFrom)
      this.expandedSplits = next
    },

    isExpanded(splitFrom) {
      return this.expandedSplits.has(splitFrom)
    },

    shortId(id) {
      return id ? id.slice(0, 8) + '…' : ''
    },
  },

  template: `
    <aside class="tx-panel">
      <div class="tx-panel-header">
        <button class="close-btn" @click="$emit('close')">✕</button>
        <div class="tx-panel-title">
          <div class="tx-panel-label">{{ cell.label }}</div>
          <div class="tx-panel-month">{{ cell.monthLabel }}</div>
        </div>
      </div>

      <div v-if="transactions.length === 0" class="tx-empty">אין עסקאות</div>

      <ul v-else class="tx-list">
        <template v-for="item in grouped" :key="item.type === 'single' ? item.tx.transaction_id : item.splitFrom">

          <!-- Regular transaction -->
          <li v-if="item.type === 'single'" class="tx-item" :class="{ 'tx-excluded': item.tx.is_excluded }">
            <div class="tx-row">
              <span class="tx-amount" :class="item.tx.is_income ? 'positive' : 'negative'">
                <AmountDisplay :amount="item.tx.amount" />
              </span>
              <span class="tx-date">{{ fmtDate(item.tx.transaction_date) }}</span>
            </div>
            <div class="tx-name">
              {{ item.tx.business_name }}
              <span v-if="item.tx.is_excluded" class="badge badge-excluded" title="הוצא ידנית מהתזרים">⊘ מוחרג</span>
            </div>
            <div class="tx-meta">
              <span v-if="item.tx.account">כרטיס {{ item.tx.account.slice(-4) }}</span>
              <span v-if="item.tx.customer_comment" class="tx-comment">💬 {{ item.tx.customer_comment }}</span>
              <span v-if="item.tx.payment_app_addressee" class="tx-addressee">→ {{ item.tx.payment_app_addressee }}</span>
              <span v-if="item.tx.is_installment && item.tx.payment_number" class="tx-installment">
                תשלום {{ item.tx.payment_number }}/{{ item.tx.total_payments }}
              </span>
            </div>
          </li>

          <!-- Split group -->
          <li v-else class="tx-item tx-split-group">
            <!-- Group header: click to expand/collapse -->
            <div class="tx-split-header" @click="toggleSplit(item.splitFrom)">
              <div class="tx-row">
                <span class="tx-amount" :class="item.subtotal >= 0 ? 'positive' : 'negative'">
                  <AmountDisplay :amount="item.subtotal" />
                </span>
                <span class="badge badge-split">✂ פיצול ({{ item.pieces.length }})</span>
              </div>
              <div class="tx-name">{{ item.pieces[0].business_name }}</div>
              <div class="tx-split-toggle">
                {{ isExpanded(item.splitFrom) ? '▲ הסתר חלקים' : '▼ הצג חלקים' }}
                <span class="tx-split-id">מקור: {{ shortId(item.splitFrom) }}</span>
              </div>
            </div>

            <!-- Expanded pieces -->
            <ul v-if="isExpanded(item.splitFrom)" class="tx-split-pieces">
              <li v-for="piece in item.pieces" :key="piece.transaction_id" class="tx-split-piece">
                <div class="tx-row">
                  <span class="tx-amount" :class="piece.is_income ? 'positive' : 'negative'">
                    <AmountDisplay :amount="piece.amount" />
                  </span>
                  <span class="tx-date">{{ fmtDate(piece.transaction_date) }}</span>
                </div>
                <div class="tx-meta">
                  <span v-if="piece.account">כרטיס {{ piece.account.slice(-4) }}</span>
                  <span class="tx-split-order">חלק {{ (piece.split_order ?? 0) + 1 }}</span>
                  <span v-if="piece.customer_comment" class="tx-comment">💬 {{ piece.customer_comment }}</span>
                </div>
              </li>
            </ul>
          </li>

        </template>
      </ul>

      <div class="tx-panel-footer">
        סה"כ:
        <span :class="total >= 0 ? 'positive' : 'negative'">
          <AmountDisplay :amount="total" />
        </span>
      </div>
    </aside>
  `
}
