import { useState } from 'react';
import { Button } from '../ui/Primitives';
import { supabase } from '../../lib/supabase';
import { useConfirm } from '../ui/useConfirm';
import {
  HANDOVER_CHECKLISTS,
  HANDOVER_FIELDS,
  HANDOVER_KINDS,
  encodeHandoverV2,
  getServiceHandoverKind,
} from '../../lib/deliverables';

// Unique-ish prefix so two files with the same name never overwrite each other in storage.
function storageStamp() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function sizeLabel(bytes = 0) {
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Developer handover builder. The fields, checklist and button text change
 * with the handover type, which starts from a guess based on the service.
 * Sending uploads every file, records the handover in project_updates and
 * moves the project to "under review by client".
 */
export function HandoverForm({ project, user, onSent, compact = false }) {
  const [confirm, confirmDialog] = useConfirm();
  const serviceTitle = project?.services?.title || '';
  const [kind, setKind] = useState(() => getServiceHandoverKind(serviceTitle));
  const [values, setValues] = useState({});
  const [files, setFiles] = useState([]);
  const [checks, setChecks] = useState({});
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const fields = HANDOVER_FIELDS[kind] || [];
  const checklist = HANDOVER_CHECKLISTS[kind] || [];
  const kindInfo = HANDOVER_KINDS.find((k) => k.id === kind);

  const setValue = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const addFiles = (list) => {
    const incoming = Array.from(list || []);
    setFiles((prev) => [...prev, ...incoming.filter((f) => !prev.some((p) => p.name === f.name))]);
  };

  const hasContent =
    fields.some((f) => String(values[f.key] || '').trim()) || files.length > 0 || note.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!project || !user?.id || !hasContent || sending) return;
    const ok = await confirm({
      title: 'Send this handover to the client?',
      body: 'The client will be asked to review it and approve the work or request changes.',
      confirmLabel: 'Send handover',
    });
    if (!ok) return;
    setSending(true);
    setError('');

    for (const file of files) {
      const storagePath = `${user.id}/projects/${project.id}/deliverables/${storageStamp()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from('project-files').upload(storagePath, file);
      if (upErr) {
        setSending(false);
        setError(`${file.name}: ${upErr.message}`);
        return;
      }
      const { error: dbErr } = await supabase.from('project_files').insert({
        project_id: project.id,
        uploaded_by: user.id,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type || 'application/octet-stream',
        storage_path: storagePath,
        category: 'deliverable',
      });
      if (dbErr) {
        setSending(false);
        setError(`${file.name}: ${dbErr.message}`);
        return;
      }
    }

    const nextStatus = 'under_review_by_client';
    const { error: statusErr } = await supabase.from('projects').update({ status: nextStatus }).eq('id', project.id);
    if (statusErr) {
      setSending(false);
      setError(statusErr.message);
      return;
    }

    const { error: logErr } = await supabase.from('project_updates').insert({
      project_id: project.id,
      author_id: user.id,
      previous_status: project.status,
      new_status: nextStatus,
      progress_percent: project.progress_percent || 0,
      note: encodeHandoverV2({
        kind,
        serviceTitle,
        values,
        files: files.map((f) => f.name),
        checklist: checklist.map((label) => ({ label, done: !!checks[label] })),
        note,
      }),
    });

    setSending(false);
    if (logErr) {
      setError(logErr.message);
      return;
    }

    setValues({});
    setFiles([]);
    setChecks({});
    setNote('');
    onSent?.();
  };

  return (
    <form className="nx-stack-md pt-dark-form" onSubmit={handleSubmit}>
      {confirmDialog}
      <div>
        <span className="nx-label" id="handover-kind-label" style={{ display: 'block', marginBottom: 8 }}>
          Handover type {!compact && <span className="nx-small" style={{ fontWeight: 400 }}>· change it if the guess is wrong</span>}
        </span>
        <div className="hb-tabs" role="group" aria-labelledby="handover-kind-label">
          {HANDOVER_KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              className={`hb-tab ${kind === k.id ? 'is-active' : ''}`}
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ho-kicker">{kind === 'maintenance' ? 'Work log for this period' : 'What the client receives'}</div>
      <div className={compact ? 'nx-stack-md' : 'hb-grid'}>
        {fields.map((f) => (
          <div key={f.key} className="nx-field" style={f.multiline && !compact ? { gridColumn: '1 / -1' } : undefined}>
            <label className="nx-label" htmlFor={`hb-${f.key}`}>
              {f.label} {f.optional && <span className="nx-small" style={{ fontWeight: 400 }}>optional</span>}
            </label>
            {f.type === 'choice' ? (
              <select id={`hb-${f.key}`} className="nx-select" value={values[f.key] || ''} onChange={(e) => setValue(f.key, e.target.value)}>
                <option value="">Choose one</option>
                {f.options.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            ) : f.multiline ? (
              <textarea
                id={`hb-${f.key}`}
                className="nx-textarea"
                rows={3}
                placeholder={f.placeholder}
                value={values[f.key] || ''}
                onChange={(e) => setValue(f.key, e.target.value)}
              />
            ) : (
              <input
                id={`hb-${f.key}`}
                type="text"
                className={`nx-input ${f.type === 'link' ? 'nx-ref' : ''}`}
                placeholder={f.placeholder}
                value={values[f.key] || ''}
                onChange={(e) => setValue(f.key, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      <div className="nx-stack-sm">
        <div className="ho-kicker">Files</div>
        <div className="hb-files">
          {files.map((file) => (
            <div key={file.name} className="hb-file">
              <span className="ho-icon" aria-hidden="true">{(file.name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}</span>
              <span style={{ flex: 1, minWidth: 0, wordBreak: 'break-all' }}>{file.name}</span>
              <span className="nx-small">{sizeLabel(file.size)}</span>
              <button
                type="button"
                className="pt-close"
                aria-label={`Remove ${file.name}`}
                onClick={() => setFiles((prev) => prev.filter((p) => p.name !== file.name))}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
          <label className="hb-add">
            <input type="file" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
            {files.length ? '+ Add more files' : '+ Add files (guides, builds, screenshots)'}
          </label>
        </div>
      </div>

      <div className="nx-stack-sm">
        <div className="ho-kicker">Checklist before sending</div>
        <div className="hb-checks">
          {checklist.map((label) => (
            <label key={label} className="hb-check">
              <input
                type="checkbox"
                checked={!!checks[label]}
                onChange={(e) => setChecks((prev) => ({ ...prev, [label]: e.target.checked }))}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="nx-field">
        <label className="nx-label" htmlFor="hb-note">Note to the client <span className="nx-small" style={{ fontWeight: 400 }}>optional</span></label>
        <textarea
          id="hb-note"
          className="nx-textarea"
          rows={3}
          placeholder="Anything they should know first"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {error && <div className="nx-alert nx-alert-error">{error}</div>}

      <div className="nx-row-between" style={{ flexWrap: 'wrap', gap: 12, borderTop: '1px solid var(--nx-dark-line)', paddingTop: 16 }}>
        <span className="nx-small" style={{ maxWidth: 360 }}>
          The client gets a checklist of everything above, then approves or asks for changes.
        </span>
        <Button type="submit" variant="accent" disabled={sending || !hasContent}>
          {sending ? 'Sending...' : kindInfo?.submitLabel || 'Send handover'}
        </Button>
      </div>
    </form>
  );
}
