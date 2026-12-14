import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';
import { useStartProject } from '../../lib/useStartProject';

const FALLBACK_SERVICES = [
  {
    id: 'web-development',
    title: 'Web Development',
    summary: 'Responsive websites built for speed and everyday business growth.',
    starting_price: 550000,
    isFallback: true,
  },
  {
    id: 'web-platform',
    title: 'Web & Cloud Platform',
    summary: 'React and PostgreSQL apps for operations, bookings, inventory and customer workflows.',
    starting_price: 850000,
    isFallback: true,
  },
  {
    id: 'client-portal',
    title: 'Client & Delivery Portal',
    summary: 'Role-based workspaces with approvals, file handoffs, tickets and Naira invoices.',
    starting_price: 1200000,
    isFallback: true,
  },
  {
    id: 'mobile-app-development',
    title: 'Mobile App Development',
    summary: 'Android and iOS apps with milestone builds and release handoffs.',
    starting_price: 1500000,
    isFallback: true,
  },
  {
    id: 'care-retainer',
    title: 'Post-Launch Care & Maintenance',
    summary: 'Updates, backups, security patches and direct support after launch.',
    starting_price: 180000,
    isFallback: true,
  },
];

const BILLING = [
  { title: 'Deposit to begin', body: 'The first invoice opens the build and your developer is assigned.' },
  { title: 'Pay as milestones land', body: 'Each milestone is billed after you approve it on staging.' },
  { title: 'Own it at handover', body: 'After the final invoice, the code, logins and database are yours.' },
];

const FAQS = [
  {
    q: 'How are projects billed?',
    a: 'In Naira, split into milestones: a deposit to start, then a payment after each approved milestone.',
  },
  {
    q: 'Who owns the code and database?',
    a: 'You do. After the final invoice we hand over the repository, deployment logins and database access.',
  },
  {
    q: 'How long does a build take?',
    a: 'It depends on the project. Your timeline is agreed in the written scope before any work starts.',
  },
  {
    q: 'Can you work on an app I already have?',
    a: 'Yes. Existing React, Vite and PostgreSQL apps can be fixed, restyled and extended.',
  },
];

function isFeatured(service) {
  return /portal/i.test(service.title || '');
}

export function ServicesPage() {
  const start = useStartProject();
  const { isAuthenticated, role } = useAuth();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase
      .from('services')
      .select('id, title, slug, summary, starting_price')
      .eq('is_active', true)
      .order('starting_price', { ascending: true })
      .then(({ data }) => {
        if (!active) return;
        setServices(data && data.length > 0 ? data : FALLBACK_SERVICES);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const getRequestHref = (service) => {
    if (!isAuthenticated) return '/register';
    if (role !== 'client') return '/contact';
    return service.isFallback ? '/client/requests' : `/client/requests?service=${service.id}`;
  };

  return (
    <div>
      <section className="pb-wrap" style={{ paddingTop: 96, paddingBottom: 40 }}>
        <div className="pb-head-row" style={{ marginBottom: 0 }}>
          <h1 className="pb-display pb-h1" style={{ maxWidth: 720 }}>What we build.</h1>
          <p className="pb-lede" style={{ maxWidth: 400 }}>
            Every service runs through the same portal, with milestone billing in Naira.
          </p>
        </div>
      </section>

      <section className="pb-wrap" style={{ paddingBottom: 96 }}>
        {loading ? (
          <p style={{ color: 'var(--nx-text-muted)' }}>Loading services...</p>
        ) : (
          <div className="pb-svc-list">
            {services.map((service) => {
              const featured = isFeatured(service);
              return (
                <article key={service.id} className={`pb-svc ${featured ? 'pb-svc-featured' : ''}`}>
                  <div className="pb-svc-name">
                    {featured && <span className="pb-tag">Most requested</span>}
                    <h2 className="pb-h3" style={{ fontSize: '1.7rem' }}>{service.title}</h2>
                    <span className="pb-mono">
                      {service.starting_price != null ? `from ${formatNaira(service.starting_price)}` : 'Custom quote'}
                    </span>
                  </div>
                  <p>{service.summary}</p>
                  <Link
                    to={getRequestHref(service)}
                    className={`pb-btn ${featured ? 'pb-btn-accent' : 'pb-btn-line'}`}
                  >
                    {isAuthenticated ? 'Request this build' : 'Get started'}
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="pb-paper pb-section">
        <div className="pb-wrap">
          <h2 className="pb-display pb-h2" style={{ marginBottom: 48 }}>How billing works</h2>
          <div className="pb-cards-3">
            {BILLING.map((item, index) => (
              <div key={item.title} className="pb-card">
                <span className="pb-mono" style={{ fontSize: '2.4rem', fontWeight: 600, color: 'var(--nx-dark)' }}>{index + 1}</span>
                <h3 className="pb-h3">{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-section">
        <div className="pb-wrap">
          <h2 className="pb-display pb-h2" style={{ marginBottom: 32 }}>Questions</h2>
          <div className="pb-faq">
            {FAQS.map((item, index) => (
              <details key={item.q} open={index === 0}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 48 }}>
            <Link to={start.to} className="pb-btn pb-btn-accent">{start.label}</Link>
            <Link to="/contact" className="pb-btn pb-btn-line">Ask a question</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
