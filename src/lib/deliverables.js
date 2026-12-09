export function getServiceHandoverKind(serviceTitle = '') {
  const normalized = String(serviceTitle).toLowerCase();
  if (normalized.includes('mobile')) return 'mobile';
  if (
    normalized.includes('maintenance') ||
    normalized.includes('support') ||
    normalized.includes('care')
  ) {
    return 'maintenance';
  }
  return 'web_portal';
}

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

export function parseHandoverNote(rawNote = '') {
  if (typeof rawNote !== 'string' || !rawNote.startsWith('HANDOVER_V1::')) {
    return null;
  }
  try {
    return JSON.parse(rawNote.slice('HANDOVER_V1::'.length));
  } catch {
    return null;
  }
}