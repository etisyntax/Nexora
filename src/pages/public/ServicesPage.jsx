import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';

export function ServicesPage() {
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
        if (active) {
          setServices(data || []);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="nx-container nx-section nx-stack-lg">
      <div>
        <h1 style={{ margin: 0 }}>Services</h1>
        <p className="nx-muted" style={{ margin: '4px 0 0' }}>
          Every active service, with starting prices.
        </p>
      </div>

      {loading ? (
        <p className="nx-muted">Loading services...</p>
      ) : (
        <div className="nx-grid-3">
          {services.map((service) => (
            <Card key={service.id} className="nx-stack-md">
              <div>
                <h2 className="nx-card-title">{service.title}</h2>
                <p className="nx-muted" style={{ margin: 0 }}>
                  {service.summary}
                </p>
              </div>
              <div className="nx-row-between" style={{ marginTop: 'auto' }}>
                <strong>
                  {service.starting_price != null
                    ? `From ${formatNaira(service.starting_price)}`
                    : 'Custom Quote'}
                </strong>
                <Link to={`/client/requests?service=${service.id}`}>
                  <Button variant="primary" size="sm">
                    Request Service
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}