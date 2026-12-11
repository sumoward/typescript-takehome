import type { NormalizedSystem } from '../types';

interface SystemDrawerProps {
  system: NormalizedSystem | null;
  systemByKey: Map<string, NormalizedSystem>;
  onClose: () => void;
  onSelectSystem: (key: string) => void;
  onRemoveSystem: (key: string) => void;
}

export function SystemDrawer({
  system,
  systemByKey,
  onClose,
  onSelectSystem,
  onRemoveSystem,
}: SystemDrawerProps) {
  if (!system) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="presentation">
      <aside
        className="drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label={`Details for ${system.name}`}
      >
        <div className="drawer-header">
          <div>
            <span className={`type-badge type-${system.system_type.toLowerCase()}`}>
              {system.system_type}
            </span>
            <h2 className="drawer-title">{system.name}</h2>
            <code className="drawer-key">{system.fides_key}</code>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close details drawer"
          >
            ✕
          </button>
        </div>

        <div className="drawer-body">
          <section className="drawer-section">
            <h3>Description</h3>
            <p className="drawer-description">
              {system.description || 'No description provided.'}
            </p>
          </section>

          <section className="drawer-section">
            <h3>
              Data Categories ({system.uniqueCategories.length})
            </h3>
            {system.uniqueCategories.length === 0 ? (
              <p className="muted">No personal data categories declared.</p>
            ) : (
              <ul className="detail-category-list">
                {system.uniqueCategories.map((cat) => (
                  <li key={cat.leaf} className="detail-category-item">
                    <span className="category-pill">{cat.leaf}</span>
                    <code className="full-key">{cat.fullKey}</code>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="drawer-section">
            <h3>
              Privacy Declarations ({system.privacy_declarations.length})
            </h3>
            {system.privacy_declarations.length === 0 ? (
              <p className="muted">
                This system has no declared privacy uses (e.g., processes only non-personal product data).
              </p>
            ) : (
              <div className="declaration-list">
                {system.privacy_declarations.map((decl, idx) => (
                  <div key={`${decl.name}-${idx}`} className="declaration-card">
                    <div className="declaration-top">
                      <strong>{decl.name}</strong>
                      <code className="use-tag">{decl.data_use}</code>
                    </div>
                    <div className="declaration-meta">
                      <span>
                        Subjects: {decl.data_subjects.join(', ') || 'None'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="drawer-section">
            <h3>
              Depends On ({system.system_dependencies.length})
            </h3>
            {system.system_dependencies.length === 0 ? (
              <p className="muted">No downstream dependencies.</p>
            ) : (
              <div className="dep-chip-list">
                {system.system_dependencies.map((depKey) => {
                  const target = systemByKey.get(depKey);
                  return (
                    <button
                      key={depKey}
                      type="button"
                      className="dep-chip"
                      onClick={() => target && onSelectSystem(depKey)}
                      disabled={!target}
                    >
                      → {target ? target.name : depKey}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="drawer-section">
            <h3>Used By ({system.dependents.length})</h3>
            {system.dependents.length === 0 ? (
              <p className="muted">No other systems depend on this system.</p>
            ) : (
              <div className="dep-chip-list">
                {system.dependents.map((depKey) => {
                  const source = systemByKey.get(depKey);
                  return (
                    <button
                      key={depKey}
                      type="button"
                      className="dep-chip"
                      onClick={() => source && onSelectSystem(depKey)}
                      disabled={!source}
                    >
                      ← {source ? source.name : depKey}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="drawer-footer">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              onRemoveSystem(system.fides_key);
              onClose();
            }}
          >
            Remove from Map
          </button>
        </div>
      </aside>
    </div>
  );
}
