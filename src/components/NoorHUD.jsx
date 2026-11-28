import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, LayoutGrid, X } from 'lucide-react';

export default function NoorHUD({ tour, currentNodeId, isTransitioning, onNavigateTo }) {
  const [destinationsOpen, setDestinationsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const node = tour.nodes[currentNodeId];
  const currentIndex = tour.orderedNodeIds.indexOf(currentNodeId);
  const canStepBack = currentIndex > 0;
  const prevNodeId = canStepBack ? tour.orderedNodeIds[currentIndex - 1] : null;

  return (
    <>
      {/* Exact Minimalist Top Bar: NOOR MALDIVES + ALL DESTINATIONS */}
      <header className="hud-topbar">
        <div
          className="hud-brand"
          role="button"
          tabIndex={0}
          onClick={() => onNavigateTo(tour.startNodeId)}
          onKeyDown={(e) => e.key === 'Enter' && onNavigateTo(tour.startNodeId)}
        >
          <span className="hud-brand-mark">{tour.brand.name}</span>
          <span className="hud-brand-sub">{tour.brand.location}</span>
        </div>

        <div className="hud-top-actions">
          <button type="button" className="glass-pill" onClick={() => setDestinationsOpen(true)}>
            <LayoutGrid size={12} />
            <span>All Destinations</span>
          </button>
        </div>
      </header>

      {/* Bottom-Left Floating Glass Card (Compact & Collapsible on Mobile) */}
      <aside className="hud-card-wrapper">
        {!collapsed ? (
          <div className={`hud-card ${isTransitioning ? 'is-transitioning' : ''}`}>
            <div className="hud-card-header">
              <span className="hud-card-eyebrow">{node.eyebrow}</span>
              <button
                type="button"
                className="hud-card-collapse"
                onClick={() => setCollapsed(true)}
                aria-label="Minimize card"
                title="Minimize"
              >
                <ChevronDown size={15} />
              </button>
            </div>

            <div className="hud-title-row">
              <h1 className="hud-card-title">{node.title}</h1>
              <div className="hud-mobile-inline-specs">
                {node.specs.map((s) => `${s.value} ${s.unit}`).join(' · ')}
              </div>
            </div>

            <div className="hud-specs">
              {node.specs.map((spec) => (
                <div key={spec.unit} className="hud-spec-item">
                  <span className="hud-spec-value">{spec.value}</span>
                  <span className="hud-spec-unit">{spec.unit}</span>
                </div>
              ))}
            </div>

            <div className="hud-card-actions">
              {node.primaryAction && (
                <button
                  type="button"
                  className="hud-btn-primary"
                  onClick={() => onNavigateTo(node.primaryAction.targetNodeId)}
                >
                  <span>{node.primaryAction.label}</span>
                  <ArrowRight size={14} />
                </button>
              )}

              {node.backAction && (
                <button
                  type="button"
                  className={`hud-btn-secondary ${node.primaryAction ? 'is-compact-mobile-back' : ''}`}
                  onClick={() => onNavigateTo(node.backAction.targetNodeId)}
                  aria-label={node.backAction.label}
                  title={node.backAction.label}
                >
                  <ArrowLeft size={13} />
                  <span className="hud-back-label">{node.backAction.label}</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className={`hud-collapsed-row ${isTransitioning ? 'is-transitioning' : ''}`}>
            {canStepBack && (
              <button
                type="button"
                className="quick-back-fab is-inline"
                onClick={() => onNavigateTo(prevNodeId)}
                aria-label="Back"
                title="Back"
              >
                <ArrowLeft size={15} />
              </button>
            )}
            <button
              type="button"
              className="glass-pill hud-expand-pill"
              onClick={() => setCollapsed(false)}
              aria-label="Expand details"
            >
              <span>{node.title}</span>
              <ChevronUp size={14} />
            </button>
          </div>
        )}

        {!collapsed && canStepBack && !isTransitioning && (
          <button
            type="button"
            className="quick-back-fab desktop-only-fab"
            onClick={() => onNavigateTo(prevNodeId)}
            aria-label="Back"
            title="Back"
          >
            <ArrowLeft size={16} />
          </button>
        )}
      </aside>

      {/* Bottom-Center Minimalist Progress Dots */}
      <nav className="hud-journey-rail" aria-label="Villa Tour Progress">
        <div className="journey-dots">
          {tour.orderedNodeIds.map((id, idx) => {
            const target = tour.nodes[id];
            const isActive = id === currentNodeId;
            return (
              <button
                key={id}
                type="button"
                className={`journey-dot ${isActive ? 'is-active' : ''}`}
                onClick={() => onNavigateTo(id)}
                title={target.title}
                aria-label={target.title}
              >
                <span
                  className="journey-dot-fill"
                  style={{ transform: `scaleX(${idx <= currentIndex ? 1 : 0})` }}
                />
              </button>
            );
          })}
        </div>
        {node.mode === 'pano360' && !isTransitioning && (
          <div className="journey-hint">Drag 360° to explore room · Scroll to zoom</div>
        )}
      </nav>

      {/* Clean All Destinations Overlay */}
      {destinationsOpen && (
        <div className="modal-backdrop" onClick={() => setDestinationsOpen(false)} role="dialog" aria-modal="true">
          <div className="destinations-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-eyebrow">NOOR MALDIVES</div>
                <h2 className="modal-title">All Spaces</h2>
              </div>
              <button
                type="button"
                className="glass-pill glass-icon-btn"
                onClick={() => setDestinationsOpen(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <div className="destinations-grid">
              {tour.orderedNodeIds.map((id) => {
                const room = tour.nodes[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`destination-card ${id === currentNodeId ? 'is-current' : ''}`}
                    onClick={() => {
                      setDestinationsOpen(false);
                      onNavigateTo(id);
                    }}
                  >
                    <img className="destination-thumb" src={room.thumb || room.image} alt={room.title} />
                    <div className="destination-card-body">
                      <span className="destination-badge">{room.eyebrow}</span>
                      <div className="destination-name">{room.title}</div>
                      <div className="destination-meta">
                        {room.specs.map((s) => `${s.value} ${s.unit}`).join(' · ')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
