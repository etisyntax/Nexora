import { Link, Navigate } from 'react-router-dom';
import { Button, Card } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPathForRole } from '../../lib/supabase';

const CAPABILITIES = [
  {
    code: '01',
    title: 'Web & cloud platforms',
    description:
      'Responsive React web applications, secure REST APIs, and PostgreSQL-backed systems engineered for scale.',
  },
  {
    code: '02',
    title: 'Client portals & workflows',
    description:
      'Role-based dashboards, milestone approvals, file delivery, and NGN invoice tracking in one unified system.',
  },
  {
    code: '03',
    title: 'Maintenance & support',
    description:
      'Transparent progress logs, structured support tickets, and ongoing post-launch reliability.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Request',
    detail: 'Submit your project brief, budget estimate, and supporting documents.',
  },
  {
    num: '02',
    title: 'Review',
    detail: 'Our team scopes deliverables, confirms timeline, and assigns your engineer.',
  },
  {
    num: '03',
    title: 'Build',
    detail: 'Track real-time percentage progress, deliverables, and direct team messages.',
  },
  {
    num: '04',
    title: 'Handover',
    detail: 'Review final outputs, approve completion, and settle invoices cleanly.',
  },
];

export function HomePage() {
  const { isAuthenticated, isActive, role, loading } = useAuth();

  if (!loading && isAuthenticated && isActive && role) {
    return <Navigate to={getDashboardPathForRole(role)} replace />;
  }

  return (
    <div>
      {/* Dark High-Contrast Hero */}
      <section className="nx-hero">
        <div className="nx-container">
          <span className="nx-hero-pill">NEXORA Client &amp; Delivery Platform</span>
          <h1 className="nx-hero-title">
            Build, track, and ship custom software with complete clarity.
          </h1>
          <p className="nx-hero-sub">
            Submit project requests, monitor real-time delivery milestones, review invoices, and
            collaborate directly with your assigned engineering team in one workspace.
          </p>
          <div className="nx-row" style={{ flexWrap: 'wrap' }}>
            <Link to="/register">
              <Button variant="primary">Start a Project Request</Button>
            </Link>
            <Link to="/contact">
              <Button variant="dark-outline">Request a Quote</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="nx-container nx-section nx-stack-lg">
        <div className="nx-row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: '1.6rem', letterSpacing: '-0.02em' }}>
              Core capabilities
            </h2>
            <p className="nx-muted" style={{ margin: '4px 0 0' }}>
              End-to-end product delivery from initial brief to production handover.
            </p>
          </div>
          <Link to="/services">
            <Button variant="secondary" size="sm">
              Explore Services →
            </Button>
          </Link>
        </div>

        <div className="nx-grid-3">
          {CAPABILITIES.map((cap) => (
            <Card key={cap.title} className="nx-card-hover">
              <div className="nx-icon-box">{cap.code}</div>
              <h3 className="nx-card-title">{cap.title}</h3>
              <p className="nx-muted" style={{ marginBottom: 0 }}>
                {cap.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Delivery Process */}
      <section className="nx-container nx-stack-lg" style={{ paddingBottom: 32 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', letterSpacing: '-0.02em' }}>
            How delivery works
          </h2>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            Four structured stages so you never wonder where your project stands.
          </p>
        </div>

        <div className="nx-grid-4">
          {STEPS.map((step) => (
            <Card key={step.num} className="nx-card-hover">
              <div className="nx-small" style={{ fontWeight: 700, color: '#2563eb' }}>
                STEP {step.num}
              </div>
              <h3 className="nx-card-title" style={{ marginTop: 6 }}>
                {step.title}
              </h3>
              <p className="nx-muted" style={{ marginBottom: 0, fontSize: '0.9rem' }}>
                {step.detail}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="nx-container" style={{ paddingTop: 24 }}>
        <Card
          style={{
            background: 'linear-gradient(135deg, #0f1b33 0%, #1e3a8a 100%)',
            color: '#ffffff',
            border: 'none',
            padding: '36px 32px',
          }}
        >
          <div className="nx-row-between">
            <div style={{ maxWidth: 560 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: '1.45rem' }}>
                Ready to launch your next project?
              </h2>
              <p style={{ margin: 0, color: '#dbeafe', fontSize: '0.95rem' }}>
                Create a client workspace in seconds or send us your requirements for a tailored quote.
              </p>
            </div>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register">
                <Button variant="primary">Create Client Account</Button>
              </Link>
              <Link to="/portfolio">
                <Button variant="dark-outline">View Portfolio</Button>
              </Link>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}