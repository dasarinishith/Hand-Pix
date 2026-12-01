import React, { useMemo } from 'react';
import { FILTERS, createFilterThumbnail } from '../constants/filters';

export default function FilterDock({
  layers,
  selectedLayerId,
  openHoldProgress,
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
    <section className="filter-dock" aria-label="Filter sequence dock">
      {FILTERS.map((filter, idx) => {
        const activeLayer = layers.find((l) => l.filterId === filter.id);
        const isSelected = selectedLayer?.filterId === filter.id;
        const isLocked = Boolean(activeLayer && !isSelected);

        return (
          <div
            key={filter.id}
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
                <span className="filter-active-dot">CURRENT</span>
              ) : isLocked ? (
                <span className="filter-locked-dot">LOCKED</span>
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
          </div>
        );
      })}
    </section>
  );
}
