export interface CatalogOption {
  value: string;
  label: string;
}

export interface CatalogSelect {
  id: string;
  label: string;
  value: string | null;
  allLabel: string;
  options: readonly CatalogOption[];
  searchable?: boolean;
  autocomplete?: boolean;
}

export interface CatalogSelectChange {
  id: string;
  value: string | null;
}
