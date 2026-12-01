import React, { useState } from 'react';

export default function ShareModal({
  imageUrl,
  hoveredTargetIds,
  lastClickedTargetId,
  onSave,
  onRetake,
}) {
  const [shareStatus, setShareStatus] = useState('');

  if (!imageUrl) return null;

  const isHov = (id) => (hoveredTargetIds.includes(id) ? 'hovered' : '');
  const isPulse = (id) => (lastClickedTargetId === id ? 'pinch-pulse' : '');

  const handleShare = async () => {
    try {
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      const file = new File([blob], `handpix-${Date.now()}.png`, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'HANDPIX Studio Creation',
          text: 'Created with two-hand gestures on HANDPIX!',
          files: [file],
        });
        setShareStatus('Shared successfully!');
        return;
      }

      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setShareStatus('Copied photo to clipboard!');
        return;
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setShareStatus('Saved to Downloads — ready to share!');
        onSave();
      }
      return;
    }

    onSave();
    setShareStatus('Saved to Downloads — ready to share!');
  };

  return (
    <div className="share-modal-backdrop" role="dialog" aria-modal="true" aria-label="Save and share photo">
      <div className="share-modal-card">
        <div className="share-modal-header">
          <span className="welcome-badge">CREATION COMPLETE</span>
          <h2>Your HANDPIX Photo is Ready!</h2>
        </div>

        <div className="share-preview-wrap">
          <img src={imageUrl} alt="Final captured HANDPIX photo" />
        </div>

        {shareStatus && <p className="share-status-msg">{shareStatus}</p>}

        <div className="share-modal-actions">
          <button
            type="button"
            data-pinch-target="share:save"
            onClick={onSave}
            className={`capture-btn ${isHov('share:save')} ${isPulse('share:save')}`}
          >
            Save Photo
          </button>

          <button
            type="button"
            data-pinch-target="share:native"
            onClick={handleShare}
            className={`panel-btn share-btn ${isHov('share:native')} ${isPulse('share:native')}`}
          >
            Share
          </button>

          <button
            type="button"
            data-pinch-target="share:retake"
            onClick={onRetake}
            className={`panel-btn ${isHov('share:retake')} ${isPulse('share:retake')}`}
          >
            New Session
          </button>
        </div>
      </div>
    </div>
  );
}
