/**
 * Handovers and project events.
 *
 * Handovers, change requests and progress changes are stored as rows in
 * project_updates. The `note` column carries a small tagged JSON payload so
 * no new tables are needed:
 *   HANDOVER_V2::{...}  structured handover (items, files, checklist)
 *   HANDOVER_V1::{...}  older single-link handover (still readable)
 *   CHANGES_V1::{...}   client asked for changes before approving
 * Anything else is a plain text note.
 */

// ---------- Handover types ----------

export const HANDOVER_KINDS = [
  { id: 'web_portal', label: 'Website or portal', submitLabel: 'Send website handover' },
  { id: 'mobile', label: 'Mobile app', submitLabel: 'Send app handover' },
  { id: 'software', label: 'Software', submitLabel: 'Send software handover' },
  { id: 'maintenance', label: 'Maintenance', submitLabel: 'Send work log' },
];

/** Best guess at the handover type from the service name. Developers can change it. */
export function getServiceHandoverKind(serviceTitle = '') {
  const normalized = String(serviceTitle).toLowerCase();
  if (normalized.includes('mobile') || normalized.includes('android') || normalized.includes('ios')) return 'mobile';
  if (normalized.includes('maintenance') || normalized.includes('support') || normalized.includes('care') || normalized.includes('retainer')) {
    return 'maintenance';
  }
  if (normalized.includes('software') || normalized.includes('desktop') || normalized.includes('custom build')) return 'software';
  return 'web_portal';
}

/**
 * The fields each handover type asks for. `type` decides how the client sees it:
 * "link" shows an Open button, "text" shows the value, "choice" picks from options.
 */
export const HANDOVER_FIELDS = {
  web_portal: [
    { key: 'live_url', label: 'Live site URL', type: 'link', placeholder: 'https://app.example.com' },
    { key: 'staging_url', label: 'Staging URL', type: 'link', placeholder: 'https://staging.example.com', optional: true },
    { key: 'repo_url', label: 'Source code repository', type: 'link', placeholder: 'github.com/...', optional: true },
    {
      key: 'access',
      label: 'How admin access was shared',
      type: 'choice',
      options: ['Sent to client email privately', 'Shared in a call', 'Client already has access'],
    },
  ],
  mobile: [
    { key: 'android_url', label: 'Play Store or Android test link', type: 'link', placeholder: 'Play Console or Firebase link', optional: true },
    { key: 'ios_url', label: 'App Store or TestFlight link', type: 'link', placeholder: 'TestFlight invite link', optional: true },
    { key: 'version', label: 'Version number', type: 'text', placeholder: '1.0.0 (build 12)' },
    { key: 'repo_url', label: 'Source code repository', type: 'link', placeholder: 'github.com/...', optional: true },
  ],
  software: [
    { key: 'download_url', label: 'Download or installer link', type: 'link', placeholder: 'Link to the installer or release' },
    { key: 'version', label: 'Version number', type: 'text', placeholder: '2.1.0' },
    { key: 'requirements', label: 'System requirements', type: 'text', placeholder: 'Windows 10 or later, 4 GB RAM', optional: true },
    {
      key: 'licence',
      label: 'How licence keys were shared',
      type: 'choice',
      options: ['Sent to client email privately', 'Shared in a call', 'No licence needed'],
    },
  ],
  maintenance: [
    { key: 'period', label: 'Period covered', type: 'text', placeholder: '1 to 30 November' },
    { key: 'links', label: 'Pull request or commit links', type: 'text', placeholder: 'One per line', optional: true, multiline: true },
    { key: 'work_done', label: 'What was fixed or updated', type: 'text', placeholder: 'One item per line', multiline: true },
  ],
};

export const HANDOVER_CHECKLISTS = {
  web_portal: ['Domain connected', 'SSL certificate active', 'Environment keys handed over', 'Walkthrough done or booked'],
  mobile: ['Store listing reviewed', 'Test accounts shared', 'Signing keys handed over', 'Release notes written'],
  software: ['Installer tested on a clean machine', 'User manual attached', 'Licence keys delivered', 'Source code handed over'],
  maintenance: ['Backups checked', 'Security updates applied', 'Uptime looked normal', 'Next check date set'],
};

export function getKindLabel(kind) {
  return HANDOVER_KINDS.find((k) => k.id === kind)?.label || 'Handover';
}

// ---------- Encoding ----------

/** Structured handover. `files` is a list of file names uploaded to project_files. */
export function encodeHandoverV2({ kind, serviceTitle, values = {}, files = [], checklist = [], note = '' }) {
  const fields = HANDOVER_FIELDS[kind] || [];
  const items = fields
    .map((f) => ({ key: f.key, label: f.label, type: f.type, value: String(values[f.key] || '').trim() }))
    .filter((item) => item.value);
  const payload = {
    v: 2,
    kind,
    serviceTitle: serviceTitle || '',
    items,
    files,
    checklist,
    note: (note || '').trim(),
  };
  return `HANDOVER_V2::${JSON.stringify(payload)}`;
}

export function encodeChangeRequest(note) {
  return `CHANGES_V1::${JSON.stringify({ v: 1, note: (note || '').trim() })}`;
}

function parseTagged(rawNote, tag) {
  if (typeof rawNote !== 'string' || !rawNote.startsWith(tag)) return null;
  try {
    return JSON.parse(rawNote.slice(tag.length));
  } catch {
    return null;
  }
}

/**
 * Any handover, old or new, as one shape:
 * { kind, serviceTitle, items: [{label, type, value}], files: [name], checklist: [{label, done}], note }
 */
export function parseHandover(rawNote) {
  const v2 = parseTagged(rawNote, 'HANDOVER_V2::');
  if (v2) {
    return {
      kind: v2.kind,
      serviceTitle: v2.serviceTitle,
      items: v2.items || [],
      files: v2.files || [],
      checklist: v2.checklist || [],
      note: v2.note || '',
    };
  }
  const v1 = parseTagged(rawNote, 'HANDOVER_V1::');
  if (v1) {
    return {
      kind: v1.kind,
      serviceTitle: v1.serviceTitle,
      items: v1.link ? [{ label: 'Link', type: 'link', value: v1.link }] : [],
      files: v1.fileName ? [v1.fileName] : [],
      checklist: [],
      note: v1.note || '',
    };
  }
  return null;
}

export function parseChangeRequest(rawNote) {
  return parseTagged(rawNote, 'CHANGES_V1::');
}

/**
 * Turn a project_updates row into a timeline event the UI can show.
 * type: handover | changes | completed | progress | note
 */
export function describeUpdate(update) {
  const handover = parseHandover(update.note);
  if (handover) {
    const count = handover.items.length + handover.files.length;
    return { type: 'handover', title: 'Handover sent', detail: count ? `${count} item${count === 1 ? '' : 's'}` : '', handover };
  }
  const changes = parseChangeRequest(update.note);
  if (changes) return { type: 'changes', title: 'Changes requested', detail: changes.note };
  if (update.new_status === 'completed') return { type: 'completed', title: 'Work approved', detail: '' };
  if (update.note === 'Progress updated' || !update.note) {
    return { type: 'progress', title: `Progress moved to ${update.progress_percent || 0}%`, detail: '' };
  }
  return { type: 'note', title: update.note, detail: '' };
}

export function normalizeUrl(url = '') {
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

// ---------- Older API, kept so existing screens keep working ----------

export function getHandoverLabels(kind) {
  if (kind === 'mobile') {
    return {
      linkLabel: 'Test build / store / repo link',
      linkPlaceholder: 'e.g. TestFlight / Play Console link or GitHub repo URL',
      fileLabel: 'Build bundle (.apk / .ipa / .zip) or release file (optional)',
      noteLabel: 'Release & test notes',
      notePlaceholder: 'e.g. Build version, test account credentials, or install notes',
      submitLabel: 'Send Mobile Handover',
    };
  }
  if (kind === 'maintenance') {
    return {
      linkLabel: 'Affected URL / ticket / commit link (optional)',
      linkPlaceholder: 'e.g. Live URL, PR link, or ticket reference',
      fileLabel: 'Screenshot or log file (optional)',
      noteLabel: 'Work summary / changelog',
      notePlaceholder: 'e.g. Bugs fixed, security patches applied, or updates completed',
      submitLabel: 'Submit Work Log',
    };
  }
  return {
    linkLabel: 'Live / staging URL or repo link',
    linkPlaceholder: 'e.g. https://app.example.com or repository URL',
    fileLabel: 'Handover guide / documentation file (optional)',
    noteLabel: 'Credentials & handover notes',
    notePlaceholder: 'e.g. Admin/role access notes, environment details, or walkthrough notes',
    submitLabel: 'Send Handover',
  };
}

export function encodeHandoverNote({ kind, serviceTitle, link, note, fileName }) {
  const payload = {
    v: 1,
    kind,
    serviceTitle: serviceTitle || '',
    link: (link || '').trim(),
    note: (note || '').trim(),
    fileName: (fileName || '').trim(),
  };
  return `HANDOVER_V1::${JSON.stringify(payload)}`;
}

/** Older reader: returns the V1 shape { link, note, fileName, serviceTitle } for any handover. */
export function parseHandoverNote(rawNote = '') {
  const h = parseHandover(rawNote);
  if (!h) return null;
  const firstLink = h.items.find((i) => i.type === 'link');
  return {
    kind: h.kind,
    serviceTitle: h.serviceTitle,
    link: firstLink?.value || '',
    note: h.note,
    fileName: h.files[0] || '',
  };
}
