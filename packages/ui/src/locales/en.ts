import type { FyLocale } from './types'

const en: FyLocale = {
  name: 'en',
  fy: {
    common: {
      loading: 'Loading...',
      empty: 'No data',
    },
    select: {
      placeholder: 'Please select',
      all: 'All',
      noMatch: 'No matching data',
      disabledTip: 'This option is unavailable',
    },
    button: {
      loading: 'Loading...',
    },
    modal: {
      ok: 'Save',
      cancel: 'Cancel',
      closeConfirmTitle: 'Notice',
      closeConfirmMessage: 'You have unsaved changes. Close anyway?',
      closeConfirmOk: 'Close anyway',
      closeConfirmCancel: 'Keep editing',
    },
    table: {
      more: 'More',
      action: 'Actions',
    },
    form: {
      search: 'Search',
      reset: 'Reset',
      expand: 'Expand',
      collapse: 'Collapse',
    },
  },
}

export default en
