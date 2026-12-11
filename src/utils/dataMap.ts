import type {
  CategoryInfo,
  DependencyEdge,
  FilterState,
  GroupByMode,
  NormalizedSystem,
  RawSystem,
  SystemGroup,
} from '../types';

export const UNDECLARED_DATA_USE_LABEL = 'No Declared Data Use';

/**
 * Extracts the most nested subcategory from a Fideslang dot-delimited key.
 * Example: "user.derived.identifiable.location" -> "location"
 */
export function extractLeafCategory(fullKey: string): string {
  const trimmed = fullKey.trim();
  if (!trimmed) return 'unknown';
  const parts = trimmed.split('.').filter(Boolean);
  return parts[parts.length - 1] ?? trimmed;
}

/**
 * Normalizes raw Fides system definitions:
 * - Deduplicates repeated fides_key entries (sample_data.json contains a duplicate orders_service)
 * - Deduplicates data categories and data uses across multiple privacy declarations
 * - Computes reverse dependency links (dependents)
 */
export function normalizeSystems(rawSystems: RawSystem[]): {
  systems: NormalizedSystem[];
  duplicateKeys: string[];
} {
  const seen = new Set<string>();
  const duplicateKeys: string[] = [];
  const deduped: RawSystem[] = [];

  for (const sys of rawSystems) {
    if (seen.has(sys.fides_key)) {
      duplicateKeys.push(sys.fides_key);
      continue;
    }
    seen.add(sys.fides_key);
    deduped.push(sys);
  }

  const dependentsMap = new Map<string, Set<string>>();
  for (const sys of deduped) {
    for (const dep of sys.system_dependencies ?? []) {
      if (!dependentsMap.has(dep)) {
        dependentsMap.set(dep, new Set());
      }
      dependentsMap.get(dep)!.add(sys.fides_key);
    }
  }

  const systems: NormalizedSystem[] = deduped.map((sys) => {
    const categoryMap = new Map<string, CategoryInfo>();
    const useSet = new Set<string>();

    for (const decl of sys.privacy_declarations ?? []) {
      if (decl.data_use) {
        useSet.add(decl.data_use);
      }
      for (const fullKey of decl.data_categories ?? []) {
        const leaf = extractLeafCategory(fullKey);
        if (!categoryMap.has(leaf)) {
          categoryMap.set(leaf, { fullKey, leaf });
        }
      }
    }

    const uniqueCategories = Array.from(categoryMap.values()).sort((a, b) =>
      a.leaf.localeCompare(b.leaf),
    );
    const uniqueDataUses = Array.from(useSet).sort((a, b) => a.localeCompare(b));
    const dependents = Array.from(dependentsMap.get(sys.fides_key) ?? []).sort();

    return {
      ...sys,
      privacy_declarations: sys.privacy_declarations ?? [],
      system_dependencies: sys.system_dependencies ?? [],
      uniqueCategories,
      uniqueDataUses,
      dependents,
    };
  });

  return { systems, duplicateKeys };
}

/** Collects all unique data uses across the full system list. */
export function getAllDataUses(systems: NormalizedSystem[]): string[] {
  const uses = new Set<string>();
  for (const sys of systems) {
    for (const use of sys.uniqueDataUses) {
      uses.add(use);
    }
  }
  return Array.from(uses).sort((a, b) => a.localeCompare(b));
}

/** Collects all unique leaf data categories across the full system list. */
export function getAllCategories(systems: NormalizedSystem[]): CategoryInfo[] {
  const map = new Map<string, CategoryInfo>();
  for (const sys of systems) {
    for (const cat of sys.uniqueCategories) {
      if (!map.has(cat.leaf)) {
        map.set(cat.leaf, cat);
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => a.leaf.localeCompare(b.leaf));
}

/**
 * Filters systems by:
 * - selected dataUse (exact match in uniqueDataUses)
 * - selected dataCategories (matches systems containing ALL selected leaf categories)
 * - searchQuery (matches name, fides_key, description, system_type, or category)
 */
export function filterSystems(
  systems: NormalizedSystem[],
  filters: FilterState,
): NormalizedSystem[] {
  const query = filters.searchQuery.trim().toLowerCase();

  return systems.filter((sys) => {
    if (filters.dataUse && !sys.uniqueDataUses.includes(filters.dataUse)) {
      return false;
    }

    if (filters.dataCategories.length > 0) {
      const sysLeaves = new Set(sys.uniqueCategories.map((c) => c.leaf));
      const matchesAll = filters.dataCategories.every((cat) => sysLeaves.has(cat));
      if (!matchesAll) return false;
    }

    if (query) {
      const haystack = [
        sys.name,
        sys.fides_key,
        sys.description,
        sys.system_type,
        ...sys.uniqueCategories.map((c) => `${c.leaf} ${c.fullKey}`),
        ...sys.uniqueDataUses,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

const SYSTEM_TYPE_ORDER = ['Application', 'Service', 'Database', 'Integration'];

/**
 * Dynamically groups systems by either system_type or data_use.
 * Note: when grouping by data_use, a system with multiple data uses appears in
 * each relevant group; systems with no declarations appear under UNDECLARED_DATA_USE_LABEL.
 */
export function groupSystems(
  systems: NormalizedSystem[],
  groupBy: GroupByMode,
): SystemGroup[] {
  const groups = new Map<string, NormalizedSystem[]>();

  if (groupBy === 'system_type') {
    for (const sys of systems) {
      const key = sys.system_type || 'Other';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(sys);
    }

    return Array.from(groups.entries())
      .sort(([a], [b]) => {
        const idxA = SYSTEM_TYPE_ORDER.indexOf(a);
        const idxB = SYSTEM_TYPE_ORDER.indexOf(b);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.localeCompare(b);
      })
      .map(([label, items]) => ({
        id: `type:${label}`,
        label,
        systems: items,
      }));
  }

  for (const sys of systems) {
    if (sys.uniqueDataUses.length === 0) {
      if (!groups.has(UNDECLARED_DATA_USE_LABEL)) {
        groups.set(UNDECLARED_DATA_USE_LABEL, []);
      }
      groups.get(UNDECLARED_DATA_USE_LABEL)!.push(sys);
    } else {
      for (const use of sys.uniqueDataUses) {
        if (!groups.has(use)) groups.set(use, []);
        groups.get(use)!.push(sys);
      }
    }
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => {
      if (a === UNDECLARED_DATA_USE_LABEL) return 1;
      if (b === UNDECLARED_DATA_USE_LABEL) return -1;
      return a.localeCompare(b);
    })
    .map(([label, items]) => ({
      id: `use:${label}`,
      label,
      systems: items,
    }));
}

/** Returns dependency edges where both endpoints exist in the visible systems list. */
export function getVisibleEdges(systems: NormalizedSystem[]): DependencyEdge[] {
  const visibleKeys = new Set(systems.map((s) => s.fides_key));
  const edges: DependencyEdge[] = [];

  for (const sys of systems) {
    for (const dep of sys.system_dependencies) {
      if (visibleKeys.has(dep) && dep !== sys.fides_key) {
        edges.push({ from: sys.fides_key, to: dep });
      }
    }
  }

  return edges;
}
