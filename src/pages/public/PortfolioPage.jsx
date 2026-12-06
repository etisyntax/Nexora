import { useEffect, useState } from 'react';
import { Button, Card } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';

const FILTERS = ['All', 'Web', 'Branding', 'Marketing'];

export function PortfolioPage() {
  const [filter, setFilter] = useState('All');
  const [items, setItems] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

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
    <div className="nx-container nx-section nx-stack-lg">
      <div className="nx-row-between">
        <div>
          <h1 style={{ margin: 0 }}>Portfolio</h1>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            Selected client work and case studies.
          </p>
        </div>

        <div className="nx-row">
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

      <div className="nx-grid-3">
        {filteredItems.map((item) => (
          <Card key={item.id} className="nx-stack-sm">
            {item.cover_image_url && (
              <img
                src={item.cover_image_url}
                alt={item.title}
                style={{
                  width: '100%',
                  height: 160,
                  objectFit: 'cover',
                  borderRadius: 8,
                  marginBottom: 8,
                }}
              />
            )}
            <div className="nx-small">{item.client_name}</div>
            <h2 className="nx-card-title">{item.title}</h2>
            <p className="nx-muted" style={{ margin: 0 }}>
              {item.summary}
            </p>
            {item.outcome && <p className="nx-small">{item.outcome}</p>}
          </Card>
        ))}
      </div>

      <section className="nx-stack-md">
        <h2 style={{ margin: 0 }}>Client testimonials</h2>
        <div className="nx-grid-2">
          {testimonials.map((t) => (
            <Card key={t.id}>
              <p style={{ marginTop: 0 }}>“{t.quote}”</p>
              <strong>{t.client_name}</strong>
              <div className="nx-small">
                {t.role_title}, {t.company}
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}