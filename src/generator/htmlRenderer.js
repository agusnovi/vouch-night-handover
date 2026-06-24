const SECTION_CONFIG = {
  immediate_action: { label: 'Immediate Action', color: '#dc2626', icon: '🔴' },
  follow_up_today: { label: 'Follow Up Today', color: '#d97706', icon: '🟡' },
  fyi_resolved: { label: 'FYI / Resolved', color: '#16a34a', icon: '🟢' },
  flagged: { label: 'Flagged for Review', color: '#7c3aed', icon: '⚠️' },
};

function renderItem(item) {
  const ids = (item.source_event_ids || []).join(', ');
  const meta = [item.room && `Room ${item.room}`, item.guest].filter(Boolean).join(' · ');
  return `
    <div style="border:1px solid #e5e7eb;border-radius:6px;padding:14px 16px;margin-bottom:10px;background:#fff;">
      <div style="font-weight:600;font-size:15px;margin-bottom:6px;">${escapeHtml(item.title)}</div>
      <div style="color:#374151;font-size:14px;line-height:1.5;">${escapeHtml(item.summary)}</div>
      ${meta ? `<div style="margin-top:8px;font-size:12px;color:#6b7280;">${escapeHtml(meta)}</div>` : ''}
      ${ids ? `<div style="margin-top:4px;font-size:11px;color:#9ca3af;">Source: ${escapeHtml(ids)}</div>` : ''}
    </div>`;
}

function renderSection(key, items) {
  const cfg = SECTION_CONFIG[key];
  if (!items || items.length === 0) return '';
  return `
    <div style="margin-bottom:28px;">
      <h2 style="font-size:16px;font-weight:700;color:${cfg.color};margin:0 0 12px;padding-bottom:6px;border-bottom:2px solid ${cfg.color};">
        ${cfg.icon} ${cfg.label}
      </h2>
      ${items.map(renderItem).join('')}
    </div>`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHtml(handover) {
  const { hotel, morning_of, generated_at, sections } = handover;

  const body = ['immediate_action', 'follow_up_today', 'fyi_resolved', 'flagged']
    .map((k) => renderSection(k, sections[k]))
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Night Handover — ${escapeHtml(hotel)} — ${escapeHtml(morning_of)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#f9fafb; margin:0; padding:24px; color:#111827; }
    .container { max-width:720px; margin:0 auto; }
    .header { background:#1e293b; color:#fff; border-radius:8px; padding:20px 24px; margin-bottom:28px; }
    .header h1 { margin:0 0 4px; font-size:20px; }
    .header p { margin:0; font-size:13px; color:#94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Night Handover — ${escapeHtml(hotel)}</h1>
      <p>Morning of ${escapeHtml(morning_of)} · Generated ${escapeHtml(generated_at)}</p>
    </div>
    ${body}
  </div>
</body>
</html>`;
}

module.exports = { renderHtml };
