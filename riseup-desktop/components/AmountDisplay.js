export default {
  name: 'AmountDisplay',
  props: {
    amount: { default: null }
  },

  computed: {
    parts() {
      if (this.amount === null || this.amount === undefined) {
        return null
      }
      // toFixed(1) for reliable 1-decimal rounding, then format integer with locale commas
      const abs = Math.abs(this.amount)
      const [intRaw, dec] = abs.toFixed(1).split('.')
      const intFormatted = parseInt(intRaw).toLocaleString('he-IL')
      return { integer: intFormatted, decimal: dec }
    }
  },

  template: `
    <template v-if="!parts">—</template>
    <template v-else>
      {{ parts.integer }}<span class="dec-sep">.</span><span :class="parts.decimal === '0' ? 'dec-zero' : 'dec-nonzero'">{{ parts.decimal }}</span> ₪
    </template>
  `
}
