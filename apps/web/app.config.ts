// Spec 005 (FR-001): "Cartório Digital Distribuído" palette.
// `ink` (stamp-ink navy) and `ledger` (paper -> night-ink neutral) are declared in main.css.
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'ink',
      neutral: 'ledger',
      success: 'emerald',
      error: 'rose',
      warning: 'amber',
      info: 'cyan',
    },
  },
});
