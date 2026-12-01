import React, { useMemo } from 'react';
import { FILTERS, createFilterThumbnail } from '../constants/filters';

export default function FilterDock({
  layers,
  selectedLayerId,
  openHoldProgress,
  compareOriginal,
  cameraConnected,
  onSelectFilter,
  onToggleCompare,
  onToggleFullFrame,
  onToggleLayerEnabled,
  onChangeIntensity,
  onRemoveSelected,
  onResetAll,
  onCapturePhoto,
}) {
  const thumbnails = useMemo(() => {
    const map = {};
    for (const filter of FILTERS) {
      map[filter.id] = createFilterThumbnail(filter.id);
    }
    return map;
  }, []);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId);

  return (
    <div className="dock-container">
      {/* Compact Layer & Comparison Control Bar */}
      <div className="studio-toolbar" aria-label="Filter layer and comparison controls">
        <div className="toolbar-group">
          <button
            type="button"
            className={`toolbar-btn ${compareOriginal ? 'active' : ''}`}
            onClick={onToggleCompare}
            disabled={layers.length === 0}
          >
            {compareOriginal ? 'Showing Original' : 'Compare Original'}
          </button>

          <button
            type="button"
            className={`toolbar-btn ${selectedLayer?.fullFrame ? 'active' : ''}`}
            onClick={onToggleFullFrame}
            disabled={!selectedLayer}
          >
            {selectedLayer?.fullFrame ? 'Windowed' : 'Full Frame'}
          </button>

          <button
            type="button"
            className={`toolbar-btn ${selectedLayer && !selectedLayer.enabled ? 'muted' : ''}`}
            onClick={onToggleLayerEnabled}
            disabled={!selectedLayer}
          >
            {selectedLayer?.enabled ? 'Layer: ON' : 'Layer: OFF'}
          </button>

          {selectedLayer && (
            <label className="intensity-control" title="Adjust filter intensity (0% to 100%)">
              <span>Intensity {Math.round((selectedLayer.intensity ?? 1) * 100)}%</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round((selectedLayer.intensity ?? 1) * 100)}
                onChange={(e) => onChangeIntensity?.(Number(e.target.value) / 100)}
              />
            </label>
          )}
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className="toolbar-btn danger"
            onClick={onRemoveSelected}
            disabled={!selectedLayer}
          >
            Remove
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={onResetAll}
            disabled={layers.length === 0}
          >
            Reset
          </button>
          <button
            type="button"
            className="toolbar-btn primary"
            onClick={onCapturePhoto}
            disabled={!cameraConnected}
          >
            Capture Photo
          </button>
        </div>
      </div>

      {/* Exactly Four Filter Cards */}
      <section className="filter-dock" aria-label="Filter selection dock">
        {FILTERS.map((filter, idx) => {
          const activeLayer = layers.find((l) => l.filterId === filter.id);
          const isSelected = selectedLayer?.filterId === filter.id;
          const isLocked = Boolean(activeLayer && !isSelected);

          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => onSelectFilter(filter.id)}
              className={[
                'filter-card',
                activeLayer ? 'has-layer' : '',
                isSelected ? 'selected' : '',
                isLocked ? 'locked' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                '--filter-accent': filter.accent,
                '--filter-accent-2': filter.secondaryAccent,
              }}
            >
              <div className="filter-thumb-wrap">
                <img src={thumbnails[filter.id]} alt={`${filter.name} filter preview`} />
                <span className="filter-badge">
                  {idx + 1}/4 · {filter.badge}
                </span>
                {isSelected ? (
                  <span className="filter-active-dot">
                    {activeLayer?.enabled ? 'ACTIVE' : 'HIDDEN'}
                  </span>
                ) : isLocked ? (
                  <span className="filter-locked-dot">
                    {activeLayer?.enabled ? 'LOCKED' : 'HIDDEN'}
                  </span>
                ) : null}
              </div>
              <div className="filter-card-meta">
                <span className="filter-name">{filter.name}</span>
                <span className="filter-desc">{filter.description}</span>
              </div>
              {isSelected && openHoldProgress > 0 && (
                <div
                  className="card-hold-bar"
                  style={{ width: `${Math.round(openHoldProgress * 100)}%` }}
                />
              )}
            </button>
          );
        })}
      </section>
    </div>
  );
}
