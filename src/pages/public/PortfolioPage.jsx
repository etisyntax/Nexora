import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';

const FILTERS = ['All', 'Web', 'Portal', 'Operations'];

export function PortfolioPage() {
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
          `${item.title} ${item.summary} ${item.outcome || ''}`
            .toLowerCase()
            .includes(filter.toLowerCase())
        );

  return (
    <div>
      <section className="nx-surface-band">
        <div className="nx-container nx-section">
          <div className="nx-row-between">
            <div style={{ maxWidth: 620 }}>
              <h1 className="nx-section-heading" style={{ fontSize: '2.1rem' }}>
                Selected work &amp; case studies
              </h1>
              <p className="nx-muted" style={{ margin: '10px 0 0', fontSize: '1.02rem' }}>
                Production web applications, internal dashboards, and client delivery systems built
                and shipped by our engineering team.
              </p>
            </div>

            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              {FILTERS.map((tab) => (
                <Button
                  key={tab}
                  size="sm"
                  variant={filter === tab ? 'primary' : 'secondary'}
                  onClick={() => setFilter(tab)}
                >
                  {tab}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="nx-container nx-section nx-stack-lg">
        {loading ? (
          <p className="nx-muted">Loading case studies...</p>
        ) : filteredItems.length === 0 ? (
          <div className="nx-empty nx-stack-md" style={{ alignItems: 'center', padding: '44px 20px' }}>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--nx-text)' }}>
              {items.length === 0
                ? 'Case studies are being prepared for publication'
                : `No published projects match "${filter}"`}
            </div>
            <p className="nx-muted" style={{ margin: 0, maxWidth: 460 }}>
              Want to see a live walkthrough of our client portal architecture or discuss a similar
              system for your team?
            </p>
            <Link to="/contact">
              <Button variant="primary" size="sm">
                Request a Walkthrough
              </Button>
            </Link>
          </div>
        ) : (
          <div className="nx-grid-3">
            {filteredItems.map((item) => (
              <Card key={item.id} className="nx-stack-sm nx-card-hover">
                {item.cover_image_url && (
                  <img
                    src={item.cover_image_url}
                    alt={item.title}
                    style={{
                      width: '100%',
                      height: 170,
                      objectFit: 'cover',
                      borderRadius: 8,
                      marginBottom: 8,
                    }}
                  />
                )}
                <div className="nx-service-tag">{item.client_name}</div>
                <h2 className="nx-card-title">{item.title}</h2>
                <p className="nx-muted" style={{ margin: 0, fontSize: '0.94rem' }}>
                  {item.summary}
                </p>
                {item.outcome && (
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 12,
                      borderTop: '1px solid var(--nx-border)',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: 'var(--nx-text)',
                    }}
                  >
                    Outcome: {item.outcome}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        {testimonials.length > 0 && (
          <section className="nx-stack-md" style={{ paddingTop: 16 }}>
            <h2 className="nx-section-heading" style={{ fontSize: '1.45rem' }}>
              Client feedback
            </h2>
            <div className="nx-grid-2">
              {testimonials.map((t) => (
                <Card key={t.id} className="nx-stack-sm">
                  <p style={{ margin: 0, fontSize: '0.98rem' }}>“{t.quote}”</p>
                  <div>
                    <strong>{t.client_name}</strong>
                    <div className="nx-small">
                      {t.role_title}, {t.company}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}
      </section>
    </div>
  );
}