export interface PrivacyDeclaration {
  name: string;
  data_categories: string[];
  data_subjects: string[];
  data_use: string;
}

export interface RawSystem {
  fides_key: string;
  name: string;
  description: string;
  system_type: string;
  privacy_declarations: PrivacyDeclaration[];
  system_dependencies: string[];
}

export interface CategoryInfo {
  fullKey: string;
  leaf: string;
}

export interface NormalizedSystem extends RawSystem {
  /** Deduplicated data categories across all privacy declarations */
  uniqueCategories: CategoryInfo[];
  /** Deduplicated data uses across all privacy declarations */
  uniqueDataUses: string[];
  /** Keys of systems that depend on this system */
  dependents: string[];
}

export type GroupByMode = 'system_type' | 'data_use';

export interface SystemGroup {
  id: string;
  label: string;
  systems: NormalizedSystem[];
}

export interface FilterState {
  dataUse: string;
  dataCategories: string[];
  searchQuery: string;
}

export interface DependencyEdge {
  from: string;
  to: string;
}
