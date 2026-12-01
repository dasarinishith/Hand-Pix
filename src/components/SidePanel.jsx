import React from 'react';
import { FILTER_MAP } from '../constants/filters';

export default function SidePanel({
  layers,
  selectedLayerId,
  isResizing,
  hoveredTargetIds,
  lastClickedTargetId,
  cameraConnected,
  onSelectLayer,
  onToggleLayer,
  onMoveLayer,
  onRemoveLayer,
  onResizeStep,
  onToggleFullFrame,
  onRemoveSelected,
  onResetAll,
  onCapturePhoto,
}) {
  const selectedLayer = layers.find((l) => l.id === selectedLayerId);
  const selectedFilter = selectedLayer ? FILTER_MAP[selectedLayer.filterId] : null;

  const isHov = (id) => (hoveredTargetIds.includes(id) ? 'hovered' : '');
  const isPulse = (id) => (lastClickedTargetId === id ? 'pinch-pulse' : '');

  // Display top-most layer first in UI stack
  const displayLayers = [...layers].reverse();

  return (
    <aside className="side-panel" aria-label="Filter window and layer controls">
      {/* 1. Selected Filter Window Section */}
      <div className="panel-section">
        <div className="panel-header-row">
          <h2>Filter Window</h2>
          {isResizing && <span className="live-resize-badge">OPEN HAND</span>}
        </div>

        {selectedLayer && selectedFilter ? (
          <div className="selected-window-box">
            <div className="selected-window-title">
              <span
                className="color-chip"
                style={{ background: selectedFilter.accent }}
              />
              <strong>{selectedFilter.name}</strong>
              <span className="window-size-readout">
                {selectedLayer.fullFrame
                  ? 'Full Frame'
                  : `${Math.round(selectedLayer.region.width * 100)}% × ${Math.round(
                      selectedLayer.region.height * 100
                    )}%`}
              </span>
            </div>

            <p className="resize-tip">
              Spread an <strong>open hand</strong> and move your palm to resize smoothly, or pinch below:
            </p>

            <div className="resize-controls-row">
              <button
                type="button"
                data-pinch-target="resize:shrink"
                onClick={() => onResizeStep(-0.08)}
                className={`panel-btn ${isHov('resize:shrink')} ${isPulse('resize:shrink')}`}
                disabled={selectedLayer.fullFrame}
              >
                − Smaller
              </button>
              <button
                type="button"
                data-pinch-target="resize:expand"
                onClick={() => onResizeStep(0.08)}
                className={`panel-btn ${isHov('resize:expand')} ${isPulse('resize:expand')}`}
                disabled={selectedLayer.fullFrame}
              >
                + Larger
              </button>
              <button
                type="button"
                data-pinch-target="resize:fullframe"
                onClick={onToggleFullFrame}
                className={`panel-btn ${selectedLayer.fullFrame ? 'active' : ''} ${isHov(
                  'resize:fullframe'
                )} ${isPulse('resize:fullframe')}`}
              >
                {selectedLayer.fullFrame ? 'Windowed' : 'Full Frame'}
              </button>
            </div>
          </div>
        ) : (
          <div className="empty-panel-box">
            No filter window selected. Pinch a filter card below to start.
          </div>
        )}
      </div>

      {/* 2. Layer Stack Section */}
      <div className="panel-section layers-section">
        <div className="panel-header-row">
          <h2>Layers ({layers.length})</h2>
          <span className="stack-hint">Top → Bottom</span>
        </div>

        {displayLayers.length === 0 ? (
          <div className="empty-panel-box">No active layers yet.</div>
        ) : (
          <div className="layers-list">
            {displayLayers.map((layer, displayIdx) => {
              const actualIdx = layers.length - 1 - displayIdx;
              const meta = FILTER_MAP[layer.filterId];
              const isSelected = layer.id === selectedLayerId;

              const selectId = `layer-select:${layer.id}`;
              const toggleId = `layer-toggle:${layer.id}`;
              const upId = `layer-up:${layer.id}`;
              const downId = `layer-down:${layer.id}`;
              const removeId = `layer-remove:${layer.id}`;

              return (
                <div
                  key={layer.id}
                  className={`layer-item ${isSelected ? 'selected' : ''} ${
                    !layer.enabled ? 'disabled' : ''
                  }`}
                >
                  <button
                    type="button"
                    data-pinch-target={selectId}
                    onClick={() => onSelectLayer(layer.id)}
                    className={`layer-main-btn ${isHov(selectId)} ${isPulse(selectId)}`}
                  >
                    <span className="color-chip" style={{ background: meta?.accent }} />
                    <span className="layer-name">{meta?.name}</span>
                  </button>

                  <div className="layer-actions">
                    <button
                      type="button"
                      data-pinch-target={toggleId}
                      onClick={() => onToggleLayer(layer.id)}
                      className={`mini-btn ${layer.enabled ? 'on' : 'off'} ${isHov(
                        toggleId
                      )} ${isPulse(toggleId)}`}
                      title={layer.enabled ? 'Disable layer' : 'Enable layer'}
                    >
                      {layer.enabled ? 'ON' : 'OFF'}
                    </button>

                    <button
                      type="button"
                      data-pinch-target={upId}
                      onClick={() => onMoveLayer(layer.id, 1)}
                      disabled={actualIdx === layers.length - 1}
                      className={`mini-btn ${isHov(upId)} ${isPulse(upId)}`}
                      title="Move layer up"
                    >
                      ↑
                    </button>

                    <button
                      type="button"
                      data-pinch-target={downId}
                      onClick={() => onMoveLayer(layer.id, -1)}
                      disabled={actualIdx === 0}
                      className={`mini-btn ${isHov(downId)} ${isPulse(downId)}`}
                      title="Move layer down"
                    >
                      ↓
                    </button>

                    <button
                      type="button"
                      data-pinch-target={removeId}
                      onClick={() => onRemoveLayer(layer.id)}
                      className={`mini-btn danger ${isHov(removeId)} ${isPulse(removeId)}`}
                      title="Remove layer"
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Global Studio Controls */}
      <div className="panel-footer-actions">
        <div className="secondary-actions-row">
          <button
            type="button"
            data-pinch-target="action:remove-selected"
            onClick={onRemoveSelected}
            disabled={!selectedLayer}
            className={`panel-btn danger-outline ${isHov('action:remove-selected')} ${isPulse(
              'action:remove-selected'
            )}`}
          >
            Remove Selected
          </button>
          <button
            type="button"
            data-pinch-target="action:reset-all"
            onClick={onResetAll}
            disabled={layers.length === 0}
            className={`panel-btn ${isHov('action:reset-all')} ${isPulse('action:reset-all')}`}
          >
            Reset All
          </button>
        </div>

        <button
          type="button"
          data-pinch-target="action:capture"
          onClick={onCapturePhoto}
          disabled={!cameraConnected}
          className={`capture-btn ${isHov('action:capture')} ${isPulse('action:capture')}`}
        >
          <span className="capture-ring" />
          <span>CAPTURE PHOTO</span>
        </button>
      </div>
    </aside>
  );
}
