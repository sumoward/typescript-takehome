import { useState } from 'react';
import type { RawSystem } from '../types';

interface AddSystemModalProps {
  existingKeys: string[];
  onClose: () => void;
  onAdd: (system: RawSystem) => void;
}

const DEFAULT_TYPES = ['Application', 'Service', 'Database', 'Integration'];

export function AddSystemModal({
  existingKeys,
  onClose,
  onAdd,
}: AddSystemModalProps) {
  const [name, setName] = useState('');
  const [systemType, setSystemType] = useState('Service');
  const [description, setDescription] = useState('');
  const [dataUse, setDataUse] = useState('improve.system');
  const [categoriesText, setCategoriesText] = useState(
    'user.provided.identifiable.contact.email',
  );
  const [selectedDeps, setSelectedDeps] = useState<string[]>([]);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('System name is required.');
      return;
    }

    const fidesKey = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

    if (!fidesKey || existingKeys.includes(fidesKey)) {
      setError('A system with this key already exists.');
      return;
    }

    const categories = categoriesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newSystem: RawSystem = {
      fides_key: fidesKey,
      name: trimmedName,
      description: description.trim() || `${trimmedName} (${systemType})`,
      system_type: systemType,
      privacy_declarations:
        dataUse.trim() || categories.length > 0
          ? [
              {
                name: 'Custom Declaration',
                data_use: dataUse.trim() || 'provide.system',
                data_categories: categories,
                data_subjects: ['customer'],
              },
            ]
          : [],
      system_dependencies: selectedDeps,
    };

    onAdd(newSystem);
    onClose();
  };

  const toggleDep = (key: string) => {
    setSelectedDeps((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-system-title"
      >
        <div className="modal-header">
          <h2 id="add-system-title">Add System to Data Map</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <label className="field">
            <span>System Name *</span>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Recommendations API"
              autoFocus
            />
          </label>

          <label className="field">
            <span>System Type</span>
            <select
              value={systemType}
              onChange={(e) => setSystemType(e.target.value)}
            >
              {DEFAULT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Description</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this system do?"
            />
          </label>

          <label className="field">
            <span>Data Use (Fideslang)</span>
            <input
              type="text"
              value={dataUse}
              onChange={(e) => setDataUse(e.target.value)}
              placeholder="e.g. improve.system"
            />
          </label>

          <label className="field">
            <span>Data Categories (comma-separated Fideslang keys)</span>
            <input
              type="text"
              value={categoriesText}
              onChange={(e) => setCategoriesText(e.target.value)}
              placeholder="user.provided.identifiable.contact.email"
            />
          </label>

          <div className="field">
            <span>System Dependencies</span>
            <div className="dep-picker">
              {existingKeys.map((key) => (
                <label key={key} className="checkbox-chip">
                  <input
                    type="checkbox"
                    checked={selectedDeps.includes(key)}
                    onChange={() => toggleDep(key)}
                  />
                  <span>{key}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add System
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
