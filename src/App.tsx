import { useMemo, useRef, useState } from 'react';
import rawSampleData from '../sample_data.json';
import type { GroupByMode, RawSystem } from './types';
import {
  filterSystems,
  getAllCategories,
  getAllDataUses,
  getVisibleEdges,
  groupSystems,
  normalizeSystems,
} from './utils/dataMap';
import { DependencyOverlay } from './components/DependencyOverlay';
import { SystemDrawer } from './components/SystemDrawer';
import { AddSystemModal } from './components/AddSystemModal';

const INITIAL_RAW = rawSampleData as RawSystem[];

export function App() {
  const [rawSystems, setRawSystems] = useState<RawSystem[]>(INITIAL_RAW);
  const [groupBy, setGroupBy] = useState<GroupByMode>('system_type');
  const [selectedDataUse, setSelectedDataUse] = useState<string>('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showDependencies, setShowDependencies] = useState<boolean>(true);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  const { systems, duplicateKeys } = useMemo(
    () => normalizeSystems(rawSystems),
    [rawSystems],
  );

  const systemByKey = useMemo(
    () => new Map(systems.map((s) => [s.fides_key, s])),
    [systems],
  );

  const allDataUses = useMemo(() => getAllDataUses(systems), [systems]);
  const allCategories = useMemo(() => getAllCategories(systems), [systems]);

  const filteredSystems = useMemo(
    () =>
      filterSystems(systems, {
        dataUse: selectedDataUse,
        dataCategories: selectedCategories,
        searchQuery,
      }),
    [systems, selectedDataUse, selectedCategories, searchQuery],
  );

  const groups = useMemo(
    () => groupSystems(filteredSystems, groupBy),
    [filteredSystems, groupBy],
  );

  const visibleEdges = useMemo(
    () => getVisibleEdges(filteredSystems),
    [filteredSystems],
  );

  const activeSystemKey = hoveredKey ?? selectedKey;

  const relatedKeys = useMemo(() => {
    if (!activeSystemKey) return null;
    const set = new Set<string>([activeSystemKey]);
    for (const edge of visibleEdges) {
      if (edge.from === activeSystemKey) set.add(edge.to);
      if (edge.to === activeSystemKey) set.add(edge.from);
    }
    return set;
  }, [activeSystemKey, visibleEdges]);

  const toggleCategory = (leaf: string) => {
    setSelectedCategories((prev) =>
      prev.includes(leaf) ? prev.filter((c) => c !== leaf) : [...prev, leaf],
    );
  };

  const hasActiveFilters =
    Boolean(selectedDataUse) ||
    selectedCategories.length > 0 ||
    Boolean(searchQuery.trim());

  const clearFilters = () => {
    setSelectedDataUse('');
    setSelectedCategories([]);
    setSearchQuery('');
  };

  const handleAddSystem = (newSys: RawSystem) => {
    setRawSystems((prev) => [...prev, newSys]);
  };

  const handleRemoveSystem = (fidesKey: string) => {
    setRawSystems((prev) => prev.filter((s) => s.fides_key !== fidesKey));
    if (selectedKey === fidesKey) setSelectedKey(null);
  };

  const handleResetData = () => {
    setRawSystems(INITIAL_RAW);
    clearFilters();
    setSelectedKey(null);
  };

  const selectedSystem = selectedKey ? systemByKey.get(selectedKey) ?? null : null;

  const layoutKey = `${groupBy}|${selectedDataUse}|${selectedCategories.join(',')}|${searchQuery}|${systems.length}`;

  return (
    <div className="app-shell">
      <header className="top-header">
        <div>
          <h1>Fides Data Map</h1>
          <p className="subtitle">
            Interactive GDPR Article 30 inventory &amp; system dependency visualizer
          </p>
        </div>

        <div className="header-stats">
          <div className="stat-chip">
            <strong>{filteredSystems.length}</strong> / {systems.length} systems
          </div>
          <div className="stat-chip">
            <strong>{groups.length}</strong> groups
          </div>
          <div className="stat-chip">
            <strong>{visibleEdges.length}</strong> dependencies
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setIsAddModalOpen(true)}
          >
            + Add System
          </button>
          {rawSystems.length !== INITIAL_RAW.length && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetData}
            >
              Reset Data
            </button>
          )}
        </div>
      </header>

      {duplicateKeys.length > 0 && (
        <div className="info-banner" role="status">
          Deduplicated {duplicateKeys.length} repeated entry from sample data (
          <code>{duplicateKeys.join(', ')}</code>).
        </div>
      )}

      <section className="controls-panel" aria-label="Map controls">
        <div className="controls-row">
          <div className="control-group">
            <span className="control-label">Group By</span>
            <div className="segmented" role="group" aria-label="Group systems by">
              <button
                type="button"
                className={groupBy === 'system_type' ? 'active' : ''}
                onClick={() => setGroupBy('system_type')}
              >
                System Type
              </button>
              <button
                type="button"
                className={groupBy === 'data_use' ? 'active' : ''}
                onClick={() => setGroupBy('data_use')}
              >
                Data Use
              </button>
            </div>
          </div>

          <label className="control-group">
            <span className="control-label">Data Use</span>
            <select
              value={selectedDataUse}
              onChange={(e) => setSelectedDataUse(e.target.value)}
            >
              <option value="">All Data Uses</option>
              {allDataUses.map((use) => (
                <option key={use} value={use}>
                  {use}
                </option>
              ))}
            </select>
          </label>

          <label className="control-group search-group">
            <span className="control-label">Search</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search systems, keys, categories..."
            />
          </label>

          <label className="toggle-label">
            <input
              type="checkbox"
              checked={showDependencies}
              onChange={(e) => setShowDependencies(e.target.checked)}
            />
            <span>Show Dependency Arrows</span>
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="category-filter-row">
          <span className="control-label">Data Categories</span>
          <div className="category-chips">
            {allCategories.map((cat) => {
              const active = selectedCategories.includes(cat.leaf);
              return (
                <button
                  key={cat.leaf}
                  type="button"
                  title={cat.fullKey}
                  className={`filter-chip ${active ? 'is-selected' : ''}`}
                  onClick={() => toggleCategory(cat.leaf)}
                >
                  {cat.leaf}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="map-stage" ref={mapContainerRef}>
        {showDependencies && groupBy === 'system_type' && (
          <DependencyOverlay
            containerRef={mapContainerRef}
            edges={visibleEdges}
            activeSystemKey={activeSystemKey}
            layoutKey={layoutKey}
          />
        )}

        {groups.length === 0 ? (
          <div className="empty-state">
            <h2>No systems match your current filters</h2>
            <p>Try clearing a data category or selecting a different data use.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={clearFilters}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="groups-grid">
            {groups.map((group) => (
              <section key={group.id} className="group-column">
                <header className="group-header">
                  <h2>{group.label}</h2>
                  <span className="group-count">{group.systems.length}</span>
                </header>

                <div className="cards-stack">
                  {group.systems.map((sys) => {
                    const isSelected = selectedKey === sys.fides_key;
                    const isRelated =
                      relatedKeys === null || relatedKeys.has(sys.fides_key);
                    const isHovered = hoveredKey === sys.fides_key;

                    return (
                      <article
                        key={`${group.id}-${sys.fides_key}`}
                        data-system-key={sys.fides_key}
                        className={[
                          'system-card',
                          isSelected ? 'is-selected' : '',
                          isHovered ? 'is-hovered' : '',
                          !isRelated ? 'is-dimmed' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => setSelectedKey(sys.fides_key)}
                        onMouseEnter={() => setHoveredKey(sys.fides_key)}
                        onMouseLeave={() => setHoveredKey(null)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedKey(sys.fides_key);
                          }
                        }}
                      >
                        <div className="card-top">
                          <h3 className="card-title">{sys.name}</h3>
                          {groupBy === 'data_use' && (
                            <span
                              className={`type-badge type-${sys.system_type.toLowerCase()}`}
                            >
                              {sys.system_type}
                            </span>
                          )}
                        </div>

                        <div className="card-categories">
                          {sys.uniqueCategories.length === 0 ? (
                            <span className="category-pill is-empty">
                              No personal data
                            </span>
                          ) : (
                            sys.uniqueCategories.map((cat) => (
                              <span
                                key={cat.leaf}
                                title={cat.fullKey}
                                className={`category-pill ${
                                  selectedCategories.includes(cat.leaf)
                                    ? 'is-matched'
                                    : ''
                                }`}
                              >
                                {cat.leaf}
                              </span>
                            ))
                          )}
                        </div>

                        <div className="card-footer">
                          <span className="dep-meta">
                            {sys.system_dependencies.length} deps ·{' '}
                            {sys.dependents.length} callers
                          </span>
                          <span className="inspect-link">Inspect →</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <SystemDrawer
        system={selectedSystem}
        systemByKey={systemByKey}
        onClose={() => setSelectedKey(null)}
        onSelectSystem={(key) => setSelectedKey(key)}
        onRemoveSystem={handleRemoveSystem}
      />

      {isAddModalOpen && (
        <AddSystemModal
          existingKeys={systems.map((s) => s.fides_key)}
          onClose={() => setIsAddModalOpen(false)}
          onAdd={handleAddSystem}
        />
      )}
    </div>
  );
}
export default App;
