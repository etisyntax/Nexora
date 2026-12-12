import { useCallback, useEffect, useState } from 'react';
import { Button, Card, PageHeader } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

const TABS = [
  { key: 'services', label: 'Services' },
  { key: 'work', label: 'Work' },
  { key: 'testimonials', label: 'Testimonials' },
  { key: 'announcements', label: 'Announcements' },
];

function Field({ id, label, children }) {
  return (
    <div className="nx-field">
      <label className="nx-label" htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

function LiveToggle({ on, onClick, busy, onLabel = 'Live', offLabel = 'Hidden' }) {
  return (
    <button type="button" className={`ad-toggle ${on ? 'is-on' : ''}`} onClick={onClick} disabled={busy} aria-pressed={on}>
      <span className="ad-toggle-dot" aria-hidden="true" />
      {on ? onLabel : offLabel}
    </button>
  );
}

export function AdminContentPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('services');

  const [services, setServices] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  const [form, setForm] = useState({});
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadAll = useCallback(async () => {
    const [srv, port, test, ann] = await Promise.all([
      supabase.from('services').select('id, title, summary, starting_price, is_active').order('starting_price', { ascending: true, nullsFirst: false }),
      supabase.from('portfolio_items').select('id, title, client_name, summary, outcome, is_published').order('created_at', { ascending: false }),
      supabase.from('testimonials').select('id, client_name, role_title, company, quote, is_published').order('created_at', { ascending: false }),
      supabase.from('announcements').select('id, title, body, created_at').order('created_at', { ascending: false }),
    ]);
    setServices(srv.data || []);
    setPortfolio(port.data || []);
    setTestimonials(test.data || []);
    setAnnouncements(ann.data || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const val = (key) => form[key] ?? '';

  const switchTab = (key) => {
    setTab(key);
    setForm({});
    setStatusMsg('');
    setErrorMsg('');
  };

  const submit = async (e, table, row, message) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    setSubmitting(true);
    const { error } = await supabase.from(table).insert(row);
    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setForm({});
    setStatusMsg(message);
    await loadAll();
  };

  const toggle = async (table, id, column, value) => {
    setBusyId(id);
    setErrorMsg('');
    const { error } = await supabase.from(table).update({ [column]: value }).eq('id', id);
    setBusyId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await loadAll();
  };

  const addService = (e) => {
    if (!val('title').trim() || !val('summary').trim()) return e.preventDefault();
    const title = val('title').trim();
    return submit(
      e,
      'services',
      {
        title,
        slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
        summary: val('summary').trim(),
        description: val('summary').trim(),
        starting_price: val('price') !== '' ? Number(val('price')) : null,
        is_active: form.hidden !== true,
      },
      'Service added.'
    );
  };

  const addWork = (e) => {
    if (!val('title').trim() || !val('client').trim() || !val('summary').trim()) return e.preventDefault();
    return submit(
      e,
      'portfolio_items',
      {
        title: val('title').trim(),
        client_name: val('client').trim(),
        summary: val('summary').trim(),
        outcome: val('outcome').trim() || null,
        cover_image_url: val('image').trim() || null,
        is_published: form.draft !== true,
        is_demo_record: false,
      },
      form.draft ? 'Saved as a draft.' : 'Case study published.'
    );
  };

  const addTestimonial = (e) => {
    if (!val('client').trim() || !val('quote').trim()) return e.preventDefault();
    return submit(
      e,
      'testimonials',
      {
        client_name: val('client').trim(),
        role_title: val('role').trim() || null,
        company: val('company').trim() || null,
        quote: val('quote').trim(),
        is_published: true,
        is_demo_record: false,
      },
      'Testimonial published.'
    );
  };

  const addAnnouncement = (e) => {
    if (!val('title').trim()) return e.preventDefault();
    return submit(
      e,
      'announcements',
      { title: val('title').trim(), body: val('body').trim() || null, created_by: user?.id || null },
      'Announcement posted.'
    );
  };

  return (
    <div className="nx-stack-lg">
      <PageHeader title="Site content" description="What the public site and portals show. Changes go live straight away." />

      <div className="pt-tabs" role="tablist" aria-label="Content type" style={{ alignSelf: 'flex-start' }}>
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={`pt-tab ${tab === t.key ? 'is-active' : ''}`} onClick={() => switchTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {statusMsg && <div className="nx-alert nx-alert-success">{statusMsg}</div>}

      {tab === 'services' && (
        <div className="pt-split">
          <div className="pt-main">
            {services.length === 0 ? (
              <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No services yet</strong></div>
            ) : (
              <div className="nx-table-wrap">
                <table className="nx-table">
                  <thead><tr><th>Service</th><th>Starting price</th><th>On site</th></tr></thead>
                  <tbody>
                    {services.map((s) => (
                      <tr key={s.id}>
                        <td><strong>{s.title}</strong><div className="pt-list-meta">{s.summary}</div></td>
                        <td className="nx-money">{s.starting_price != null ? formatNaira(s.starting_price) : '—'}</td>
                        <td><LiveToggle on={s.is_active} busy={busyId === s.id} onClick={() => toggle('services', s.id, 'is_active', !s.is_active)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <Card className="pt-side" style={{ alignSelf: 'flex-start' }}>
            <form onSubmit={addService} className="nx-stack-md">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Add service</h2>
              <Field id="srv-title" label="Name"><input id="srv-title" className="nx-input" value={val('title')} onChange={set('title')} required /></Field>
              <Field id="srv-summary" label="Short description"><input id="srv-summary" className="nx-input" value={val('summary')} onChange={set('summary')} required /></Field>
              <Field id="srv-price" label="Starting price (₦)"><input id="srv-price" type="number" min="0" step="0.01" className="nx-input" value={val('price')} onChange={set('price')} /></Field>
              <label className="ad-check"><input type="checkbox" checked={form.hidden !== true} onChange={(e) => setForm((p) => ({ ...p, hidden: !e.target.checked }))} /> Show on the website</label>
              <div><Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Add service'}</Button></div>
            </form>
          </Card>
        </div>
      )}

      {tab === 'work' && (
        <div className="pt-split">
          <div className="pt-main">
            {portfolio.length === 0 ? (
              <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No case studies yet</strong></div>
            ) : (
              <div className="nx-table-wrap">
                <table className="nx-table">
                  <thead><tr><th>Project</th><th>Client</th><th>Status</th></tr></thead>
                  <tbody>
                    {portfolio.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.title}</strong><div className="pt-list-meta">{p.outcome || p.summary}</div></td>
                        <td>{p.client_name}</td>
                        <td><LiveToggle on={p.is_published} onLabel="Published" offLabel="Draft" busy={busyId === p.id} onClick={() => toggle('portfolio_items', p.id, 'is_published', !p.is_published)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <Card className="pt-side" style={{ alignSelf: 'flex-start' }}>
            <form onSubmit={addWork} className="nx-stack-md">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Add case study</h2>
              <Field id="port-title" label="Project name"><input id="port-title" className="nx-input" value={val('title')} onChange={set('title')} required /></Field>
              <Field id="port-client" label="Client"><input id="port-client" className="nx-input" value={val('client')} onChange={set('client')} required /></Field>
              <Field id="port-summary" label="Summary"><textarea id="port-summary" className="nx-textarea" rows={3} value={val('summary')} onChange={set('summary')} required /></Field>
              <Field id="port-outcome" label="Outcome (optional)"><input id="port-outcome" className="nx-input" placeholder="Bookings up 40% in two months" value={val('outcome')} onChange={set('outcome')} /></Field>
              <Field id="port-image" label="Cover image link (optional)"><input id="port-image" type="url" className="nx-input" placeholder="https://" value={val('image')} onChange={set('image')} /></Field>
              <label className="ad-check"><input type="checkbox" checked={form.draft === true} onChange={set('draft')} /> Save as draft</label>
              <div><Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save case study'}</Button></div>
            </form>
          </Card>
        </div>
      )}

      {tab === 'testimonials' && (
        <div className="pt-split">
          <div className="pt-main nx-stack-sm">
            {testimonials.length === 0 ? (
              <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No testimonials yet</strong></div>
            ) : (
              testimonials.map((t) => (
                <Card key={t.id} className="ad-quote">
                  <blockquote>{t.quote}</blockquote>
                  <div className="nx-row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                    <span className="nx-small">
                      <strong style={{ color: 'var(--nx-text)' }}>{t.client_name}</strong>
                      {[t.role_title, t.company].filter(Boolean).length > 0 && `, ${[t.role_title, t.company].filter(Boolean).join(', ')}`}
                    </span>
                    <LiveToggle on={t.is_published} onLabel="Published" offLabel="Hidden" busy={busyId === t.id} onClick={() => toggle('testimonials', t.id, 'is_published', !t.is_published)} />
                  </div>
                </Card>
              ))
            )}
          </div>
          <Card className="pt-side" style={{ alignSelf: 'flex-start' }}>
            <form onSubmit={addTestimonial} className="nx-stack-md">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Add testimonial</h2>
              <Field id="test-client" label="Client name"><input id="test-client" className="nx-input" value={val('client')} onChange={set('client')} required /></Field>
              <div className="nx-grid-2">
                <Field id="test-role" label="Role"><input id="test-role" className="nx-input" value={val('role')} onChange={set('role')} /></Field>
                <Field id="test-company" label="Company"><input id="test-company" className="nx-input" value={val('company')} onChange={set('company')} /></Field>
              </div>
              <Field id="test-quote" label="Quote"><textarea id="test-quote" className="nx-textarea" rows={4} value={val('quote')} onChange={set('quote')} required /></Field>
              <div><Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Publish'}</Button></div>
            </form>
          </Card>
        </div>
      )}

      {tab === 'announcements' && (
        <div className="pt-split">
          <div className="pt-main nx-stack-sm">
            {announcements.length === 0 ? (
              <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No announcements yet</strong></div>
            ) : (
              <div className="pt-list">
                {announcements.map((a) => (
                  <div key={a.id} className="pt-list-item" style={{ alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pt-list-title">{a.title}</div>
                      {a.body && <div className="pt-list-meta" style={{ color: 'var(--nx-text)' }}>{a.body}</div>}
                    </div>
                    <span className="pt-list-meta">{formatDate(a.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Card className="pt-side" style={{ alignSelf: 'flex-start' }}>
            <form onSubmit={addAnnouncement} className="nx-stack-md">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Post announcement</h2>
              <Field id="ann-title" label="Title"><input id="ann-title" className="nx-input" value={val('title')} onChange={set('title')} required /></Field>
              <Field id="ann-body" label="Details (optional)"><textarea id="ann-body" className="nx-textarea" rows={4} value={val('body')} onChange={set('body')} /></Field>
              <div><Button type="submit" disabled={submitting}>{submitting ? 'Posting...' : 'Post'}</Button></div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
