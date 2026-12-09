import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';

const FALLBACK_SERVICES = [
  {
    id: 'web-development',
    title: 'Web Development',
    summary:
      'Responsive websites and web builds crafted for speed, clarity, and everyday business growth.',
    starting_price: 550000,
    isFallback: true,
  },
  {
    id: 'mobile-app-development',
    title: 'Mobile App Development',
    summary:
      'Mobile applications built for Android and iOS with clear milestone builds and release handoffs.',
    starting_price: 1500000,
    isFallback: true,
  },
  {
    id: 'web-platform',
    title: 'Web & Cloud Platform',
    summary:
      'Full-stack React and PostgreSQL web applications built for internal operations, bookings, inventory, and customer workflows.',
    starting_price: 850000,
    isFallback: true,
  },
  {
    id: 'client-portal',
    title: 'Client & Delivery Portal',
    summary:
      'Role-based workspaces with milestone approvals, file handoffs, support tickets, and Naira invoice tracking.',
    starting_price: 1200000,
    isFallback: true,
  },
  {
    id: 'care-retainer',
    title: 'Post-Launch Care & Maintenance',
    summary:
      'Ongoing feature updates, database backups, security patches, and direct engineering support after launch.',
    starting_price: 180000,
    isFallback: true,
  },
];

export function ServicesPage() {
  const { isAuthenticated, role } = useAuth();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase
      .from('services')
      .select('id, title, slug, summary, starting_price')
      .eq('is_active', true)
      .order('title', { ascending: true })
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
      <section className="nx-surface-band">
        <div className="nx-container nx-section">
          <div className="nx-row-between">
            <div style={{ maxWidth: 640 }}>
              <h1 className="nx-section-heading" style={{ fontSize: '2.1rem' }}>
                Services &amp; starting rates
              </h1>
              <p className="nx-muted" style={{ margin: '10px 0 0', fontSize: '1.02rem' }}>
                Every project starts with a written scope, fixed milestone breakdown, and Naira
                estimate before development begins.
              </p>
            </div>
            <Link to="/contact">
              <Button variant="primary">Request a Custom Quote</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="nx-container nx-section nx-stack-lg">
        {loading ? (
          <p className="nx-muted">Loading active services...</p>
        ) : (
          <div className="nx-grid-3">
            {services.map((service) => (
              <article key={service.id} className="nx-service-panel">
                <div>
                  <div className="nx-row-between" style={{ marginBottom: 10 }}>
                    <span className="nx-service-tag">Fixed Milestone Scope</span>
                    <span className="nx-service-price">
                      {service.starting_price != null
                        ? `From ${formatNaira(service.starting_price)}`
                        : 'Custom Quote'}
                    </span>
                  </div>
                  <h2 className="nx-card-title">{service.title}</h2>
                  <p className="nx-muted" style={{ margin: '0 0 20px', fontSize: '0.94rem' }}>
                    {service.summary}
                  </p>
                </div>

                <div className="nx-service-footer nx-row-between">
                  <span style={{ fontSize: '0.82rem', color: 'var(--nx-text-muted)' }}>
                    Includes staging &amp; handoff
                  </span>
                  <Link to={getRequestHref(service)}>
                    <Button variant="primary" size="sm">
                      {isAuthenticated ? 'Request Build' : 'Get Started'}
                    </Button>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}