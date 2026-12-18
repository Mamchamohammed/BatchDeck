export interface Filters {
  query: string
  status: string
  category: string
}

export const emptyFilters: Filters = { query: '', status: '', category: '' }
