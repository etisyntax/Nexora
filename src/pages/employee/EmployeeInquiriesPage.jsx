import { useEffect, useState } from 'react';
import { Button, PageHeader, StatusPill } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';

const TYPE_LABELS = { quotation: 'Quotation', general: 'General' };

export function EmployeeInquiriesPage() {
  const [inquiries, setInquiries] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('new');

  const loadInquiries = async () => {
    const { data } = await supabase
      .from('public_inquiries')
      .select('id, full_name, email, phone, inquiry_type, message, status')
      .order('created_at', { ascending: false });
    setInquiries(data || []);
  };

  useEffect(() => {
    void loadInquiries();
  }, []);

  const markReviewed = async (id) => {
    await supabase.from('public_inquiries').update({ status: 'reviewed' }).eq('id', id);
    await loadInquiries();
  };

  const newOnes = inquiries.filter((i) => i.status === 'new');
  const shown = tab === 'new' ? newOnes : inquiries;
  const selected = inquiries.find((i) => i.id === selectedId) || shown[0] || null;

  return (
    <div className="nx-stack-lg">
      <PageHeader
        title="Public inquiries"
        description="Messages sent from the contact page."
        actions={
          <div className="pt-tabs" role="group" aria-label="Filter inquiries">
            <button type="button" className={`pt-tab ${tab === 'new' ? 'is-active' : ''}`} aria-pressed={tab === 'new'} onClick={() => setTab('new')}>
              New<span className="pt-count">{newOnes.length}</span>
            </button>
            <button type="button" className={`pt-tab ${tab === 'all' ? 'is-active' : ''}`} aria-pressed={tab === 'all'} onClick={() => setTab('all')}>
              All<span className="pt-count">{inquiries.length}</span>
            </button>
          </div>
        }
      />

      {shown.length === 0 ? (
        <div className="nx-empty">
          <strong style={{ color: 'var(--nx-text)' }}>{tab === 'new' ? 'You are all caught up' : 'No inquiries yet'}</strong>
        </div>
      ) : (
        <div className="pt-inbox">
          <div className="pt-inbox-list">
            {shown.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`pt-inbox-item ${selected?.id === r.id ? 'is-active' : ''}`}
                onClick={() => setSelectedId(r.id)}
              >
                <div className="nx-row-between">
                  <strong>{r.full_name}</strong>
                  <StatusPill status={r.status} />
                </div>
                <span className="pt-list-meta">{TYPE_LABELS[r.inquiry_type] || r.inquiry_type}</span>
                <span className="pt-inbox-preview">{r.message}</span>
              </button>
            ))}
          </div>

          {selected && (
            <article className="pt-inbox-detail">
              <div className="nx-row-between" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div>
                  <h2 className="nx-card-title" style={{ margin: 0, fontSize: '1.5rem' }}>{selected.full_name}</h2>
                  <div className="nx-small">
                    <a href={`mailto:${selected.email}`}>{selected.email}</a>
                    {selected.phone ? ` · ${selected.phone}` : ''}
                  </div>
                </div>
                <span className="nx-pill nx-pill-new">{TYPE_LABELS[selected.inquiry_type] || selected.inquiry_type}</span>
              </div>
              <p className="pt-inbox-message">{selected.message}</p>
              <div className="nx-row" style={{ flexWrap: 'wrap' }}>
                <a
                  className="nx-btn nx-btn-primary"
                  href={`mailto:${selected.email}?subject=${encodeURIComponent('Re: your Nexora inquiry')}`}
                >
                  Reply by email
                </a>
                {selected.status === 'new' && (
                  <Button variant="secondary" onClick={() => markReviewed(selected.id)}>
                    Mark reviewed
                  </Button>
                )}
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
}
