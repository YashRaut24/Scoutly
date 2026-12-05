// src/components/HistorySidebar.jsx
import React from 'react';
import { CircleHelp, Compass, MoreVertical, Pin, Plus, Settings, Trash2, Zap } from 'lucide-react';
import './HistorySidebar.css';

export default function HistorySidebar({
  history = [],
  activeReportId,
  onNewResearch,
  onSelectReport,
  onTogglePin,
  onDeleteReport
}) {
  const formatHistoryTime = (value) => {
    if (!value) return 'Today';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return 'Today';

    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  return (
    <aside className="history-sidebar">
      <div className="sidebar-brand">
        <div className="scoutly-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="brand-copy">
          <span>Scoutly</span>
          <small>Agent</small>
        </div>
      </div>

      <div className="sidebar-divider" />

      <div className="history-section-label">Research History</div>

      <div className="research-history-list">
        {history.length === 0 ? (
          <div className="research-empty-state">No research history yet</div>
        ) : (
          history.map((item, index) => {
            const isDeep = item.depth === 'deep' || item.depth === 'deep_dive';

            return (
              <div
                key={item._id}
                className={`history-item ${activeReportId === item._id ? 'active' : ''}`}
                onClick={() => onSelectReport(item)}
              >
                <span className="history-index">{String(index + 1).padStart(2, '0')}</span>

                <div className="history-content">
                  {isDeep ? (
                    <Compass className="depth-icon deep" title="Deep Dive" />
                  ) : (
                    <Zap className="depth-icon quick" title="Quick Summary" />
                  )}

                  <div className="history-text">
                    <span className="history-query" title={item.query}>
                      {item.query}
                    </span>
                    <span className="history-time">
                      {formatHistoryTime(item.updatedAt || item.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="history-actions">
                  <button
                    type="button"
                    className={`action-btn ${item.isPinned ? 'pinned' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePin(item._id);
                    }}
                    title={item.isPinned ? "Unpin" : "Pin"}
                  >
                    <Pin className="action-icon" />
                  </button>

                  <button
                    type="button"
                    className="action-btn delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteReport(item._id);
                    }}
                    title="Delete"
                  >
                    <Trash2 className="action-icon" />
                  </button>

                  <MoreVertical className="history-more-icon" />
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="sidebar-footer">
        <button type="button" className="new-research-btn" onClick={onNewResearch}>
          <Plus size={18} />
          New Research
        </button>

        <div className="sidebar-links">
          <span className="sidebar-link-item">
            <Settings size={15} />
            Settings
          </span>
          <span className="sidebar-link-item">
            <CircleHelp size={15} />
            Help & Support
          </span>
        </div>

        <div className="sidebar-quote">
          <span>Research is to see what everybody else has seen, and to think what nobody else has thought.</span>
          <strong>- Albert Szent-Gyorgyi</strong>
        </div>
      </div>
    </aside>
  );
}
