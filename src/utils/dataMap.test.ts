import { describe, expect, it } from 'vitest';
import sampleData from '../../sample_data.json';
import type { RawSystem } from '../types';
import {
  UNDECLARED_DATA_USE_LABEL,
  extractLeafCategory,
  filterSystems,
  getAllCategories,
  getAllDataUses,
  getVisibleEdges,
  groupSystems,
  normalizeSystems,
} from './dataMap';

describe('extractLeafCategory', () => {
  it('extracts the most nested subcategory from a Fideslang key', () => {
    expect(extractLeafCategory('user.derived.identifiable.location')).toBe('location');
    expect(extractLeafCategory('user.derived.identifiable.device.cookie_id')).toBe('cookie_id');
    expect(extractLeafCategory('user.provided.identifiable.financial')).toBe('financial');
  });

  it('handles flat or empty keys gracefully', () => {
    expect(extractLeafCategory('email')).toBe('email');
    expect(extractLeafCategory('   ')).toBe('unknown');
  });
});

describe('normalizeSystems', () => {
  it('deduplicates duplicate fides_key entries from sample_data.json', () => {
    const { systems, duplicateKeys } = normalizeSystems(sampleData as RawSystem[]);
    expect(duplicateKeys).toEqual(['orders_service']);
    expect(systems).toHaveLength(10);
  });

  it('deduplicates data categories across multiple privacy declarations', () => {
    const { systems } = normalizeSystems(sampleData as RawSystem[]);
    const storefront = systems.find((s) => s.fides_key === 'store_app');
    expect(storefront).toBeDefined();
    expect(storefront!.uniqueCategories.map((c) => c.leaf)).toEqual([
      'cookie_id',
      'email',
      'ip_address',
      'location',
    ]);
  });

  it('computes reverse dependents accurately', () => {
    const { systems } = normalizeSystems(sampleData as RawSystem[]);
    const db = systems.find((s) => s.fides_key === 'app_database');
    expect(db!.dependents).toEqual([
      'checkout_app',
      'orders_service',
      'privacy_app',
      'store_app',
    ]);
  });
});

describe('filterSystems', () => {
  const { systems } = normalizeSystems(sampleData as RawSystem[]);

  it('filters by data use', () => {
    const result = filterSystems(systems, {
      dataUse: 'advertising.first_party',
      dataCategories: [],
      searchQuery: '',
    });
    expect(result.map((s) => s.fides_key).sort()).toEqual([
      'email_integration',
      'store_app',
    ]);
  });

  it('filters by multiple selected data categories', () => {
    const result = filterSystems(systems, {
      dataUse: '',
      dataCategories: ['financial', 'email'],
      searchQuery: '',
    });
    expect(result.map((s) => s.fides_key).sort()).toEqual([
      'app_database',
      'checkout_app',
      'orders_service',
      'payments_integration',
    ]);
  });

  it('filters by search query across names, keys, and categories', () => {
    const result = filterSystems(systems, {
      dataUse: '',
      dataCategories: [],
      searchQuery: 'stripe',
    });
    expect(result.map((s) => s.fides_key)).toEqual(['payments_integration']);
  });
});

describe('groupSystems', () => {
  const { systems } = normalizeSystems(sampleData as RawSystem[]);

  it('groups dynamically by system_type in canonical order', () => {
    const groups = groupSystems(systems, 'system_type');
    expect(groups.map((g) => g.label)).toEqual([
      'Application',
      'Service',
      'Database',
      'Integration',
    ]);
  });

  it('groups dynamically by data_use and places undeclared systems at the end', () => {
    const groups = groupSystems(systems, 'data_use');
    expect(groups[groups.length - 1].label).toBe(UNDECLARED_DATA_USE_LABEL);
    expect(groups[groups.length - 1].systems.map((s) => s.fides_key)).toEqual([
      'search_database',
    ]);
  });

  it('extracts all unique data uses and categories and visible edges', () => {
    expect(getAllDataUses(systems)).toHaveLength(5);
    expect(getAllCategories(systems).map((c) => c.leaf)).toEqual([
      'cookie_id',
      'email',
      'financial',
      'ip_address',
      'location',
    ]);
    const edges = getVisibleEdges(systems);
    expect(edges.length).toBeGreaterThan(10);
  });
});
