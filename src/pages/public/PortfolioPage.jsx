import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useStartProject } from '../../lib/useStartProject';

const FILTERS = ['All', 'Web', 'Portal', 'Mobile', 'Operations'];

export function PortfolioPage() {
  const start = useStartProject();
  const [filter, setFilter] = useState('All');
  const [items, setItems] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase
        .from('portfolio_items')
        .select('id, title, client_name, summary, outcome, cover_image_url')
        .eq('is_published', true)
        .eq('is_demo_record', false)
        .order('completed_date', { ascending: false }),
      supabase
        .from('testimonials')
        .select('id, client_name, role_title, company, quote')
        .eq('is_published', true)
        .eq('is_demo_record', false),
    ]).then(([portRes, testRes]) => {
      if (!active) return;
      setItems(portRes.data || []);
      setTestimonials(testRes.data || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredItems =
    filter === 'All'
      ? items
      : items.filter((item) =>
          `${item.title} ${item.summary} ${item.outcome || ''}`.toLowerCase().includes(filter.toLowerCase())
        );

  return (
    <div>
      <section className="pb-wrap" style={{ paddingTop: 96, paddingBottom: 48 }}>
        <h1 className="pb-display pb-h1" style={{ maxWidth: 760 }}>Work we have shipped.</h1>
        {items.length > 0 && (
          <div className="pb-filters" role="group" aria-label="Filter work" style={{ marginTop: 36 }}>
            {FILTERS.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`pb-filter ${filter === tab ? 'is-active' : ''}`}
                aria-pressed={filter === tab}
                onClick={() => setFilter(tab)}
              >
                {tab === 'All' ? 'All work' : tab}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="pb-wrap" style={{ paddingBottom: 96 }}>
        {loading ? (
          <p style={{ color: 'var(--nx-text-muted)' }}>Loading work...</p>
        ) : filteredItems.length === 0 ? (
          <div className="pb-empty">
            <h2 className="pb-h3">{items.length === 0 ? 'Case studies are on the way.' : `Nothing tagged "${filter}" yet.`}</h2>
            <p>Want a walkthrough of the portal instead?</p>
            <Link to="/contact" className="pb-btn pb-btn-dark">Request a walkthrough</Link>
          </div>
        ) : (
          <div className="pb-work-grid">
            {filteredItems.map((item) => (
              <article key={item.id} className="pb-work">
                {item.cover_image_url ? (
                  <img className="pb-work-cover" src={item.cover_image_url} alt={item.title} loading="lazy" />
                ) : (
                  <div className="pb-work-cover" aria-hidden="true">{(item.title || '?').slice(0, 1)}</div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
                  <h2 className="pb-h3">{item.title}</h2>
                  {item.client_name && <span style={{ fontSize: '0.85rem', color: 'var(--nx-text-muted)' }}>{item.client_name}</span>}
                </div>
                <p>{item.summary}</p>
                {item.outcome && (
                  <p style={{ color: 'var(--nx-text)', fontWeight: 500 }}>
                    <span style={{ color: 'var(--nx-accent-dark)', fontWeight: 600 }}>Outcome </span>
                    {item.outcome}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {testimonials.length > 0 && (
        <section className="pb-paper pb-section">
          <div className="pb-wrap">
            <h2 className="pb-display pb-h2" style={{ marginBottom: 40 }}>What clients say</h2>
            <div className="pb-testimonials">
              {testimonials.map((t) => (
                <figure key={t.id} className="pb-testimonial" style={{ margin: 0 }}>
                  <p>“{t.quote}”</p>
                  <figcaption>
                    <strong>{t.client_name}</strong>
                    <div style={{ fontSize: '0.88rem', color: 'var(--nx-text-muted)' }}>
                      {[t.role_title, t.company].filter(Boolean).join(', ')}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="pb-section">
        <div className="pb-wrap">
          <div className="pb-strip">
            <h2 className="pb-h3" style={{ fontSize: '1.7rem' }}>Want yours on this page next?</h2>
            <Link to={start.to} className="pb-btn pb-btn-accent">{start.label}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
