export default {
  props: ['importing', 'importResult'],
  emits: ['import'],

  methods: {
    onFileChange(e) {
      const file = e.target.files[0]
      if (file) {
        this.$emit('import', file)
        e.target.value = ''   // reset so same file can be re-selected
      }
    }
  },

  template: `
    <header class="app-header">
      <span class="app-title">riseup-desktop</span>

      <div class="header-actions">
        <span v-if="importResult" class="import-result">
          {{ importResult.error
              ? 'שגיאה: ' + importResult.error
              : 'נוספו ' + importResult.added + ' עסקאות (סה"כ ' + importResult.total + ')' }}
        </span>

        <label class="btn" :class="{ disabled: importing }">
          <input type="file" accept=".json" style="display:none" @change="onFileChange" :disabled="importing" />
          {{ importing ? 'מייבא...' : 'ייבוא JSON' }}
        </label>
      </div>
    </header>
  `
}
