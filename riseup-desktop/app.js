import { createApp } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js'
import AppHeader       from './components/AppHeader.js'
import DataGrid        from './components/DataGrid.js'
import TransactionPanel from './components/TransactionPanel.js'

createApp({
  components: { AppHeader, DataGrid, TransactionPanel },

  data() {
    return {
      transactions:  [],
      loading:       false,
      selectedCell:  null,
      importing:     false,
      importResult:  null,
    }
  },

  async mounted() {
    await this.loadData()
  },

  computed: {
    selectedTransactions() {
      if (!this.selectedCell) return []
      const { month, filter } = this.selectedCell
      return this.transactions.filter(t => t.budget_month === month && filter(t))
    }
  },

  methods: {
    async loadData() {
      this.loading = true
      const res = await fetch('/api/transactions')
      this.transactions = await res.json()
      this.loading = false
    },

    async importFile(file) {
      this.importing    = true
      this.importResult = null
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/import', { method: 'POST', body: form })
      this.importResult = await res.json()
      this.importing = false
      await this.loadData()
    },

    selectCell(cell) {
      this.selectedCell = this.selectedCell?.key === cell.key ? null : cell
    },
  },

  template: `
    <div class="app-layout">
      <AppHeader
        :importing="importing"
        :importResult="importResult"
        @import="importFile"
      />

      <div v-if="loading" class="loading">טוען נתונים...</div>

      <div v-else-if="transactions.length === 0" class="empty-state">
        אין נתונים. ייבא קובץ JSON מ-riseup.
      </div>

      <div v-else class="content-layout">
        <DataGrid
          :transactions="transactions"
          :selectedCell="selectedCell"
          @select-cell="selectCell"
        />
        <TransactionPanel
          v-if="selectedCell"
          :cell="selectedCell"
          :transactions="selectedTransactions"
          :allTransactions="transactions"
          @close="selectedCell = null"
        />
      </div>
    </div>
  `
}).mount('#app')
