import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Primitives';

const ONBOARDING_STEPS = [
  {
    number: 'Step 01',
    title: 'Create your account',
    body: 'Sign up in seconds to open your private client portal.',
    actionText: 'Register',
    actionTo: '/register',
    featured: false,
  },
  {
    number: 'Step 02',
    title: 'Send your brief',
    body: 'Pick a service, attach your roadmap, and set your Naira budget.',
    actionText: 'New request',
    actionTo: '/client/requests',
    featured: false,
  },
  {
    number: 'Step 03',
    title: 'Get matched',
    body: 'We review your scope and assign a dedicated developer.',
    actionText: 'Services',
    actionTo: '/services',
    featured: false,
  },
  {
    number: 'Step 04',
    title: 'Track, pay & launch',
    body: 'Follow milestones, download files, and pay invoices in one place.',
    actionText: 'My projects',
    actionTo: '/client/projects',
    featured: true,
  },
];

const CAPABILITIES = [
  {
    category: 'Web & Systems',
    price: 'From ₦850,000',
    title: 'Custom Web Apps',
    description: 'React & PostgreSQL apps for operations, bookings, and workflows.',
    deliverables: ['Live deployment', 'Source code', 'Handoff docs'],
    popular: false,
  },
  {
    category: 'Client Operations',
    price: 'From ₦1,200,000',
    title: 'Client & Billing Portals',
    description: 'Role-based workspaces for milestones, file drops, and Naira invoices.',
    deliverables: ['Role permissions', 'File vault', 'Invoice ledger'],
    popular: true,
  },
  {
    category: 'Continuous Care',
    price: 'From ₦180,000 / mo',
    title: 'Support & Retainers',
    description: 'Ongoing updates, bug fixes, and priority engineering tickets.',
    deliverables: ['Priority support', 'Health checks', 'Uptime care'],
    popular: false,
  },
];

const DELIVERY_PHASES = [
  {
    phase: 'Days 1–3',
    name: 'Scope & Quote',
    summary: 'Fixed Naira quote and milestone schedule.',
  },
  {
    phase: 'Week 1',
    name: 'Core Setup',
    summary: 'Auth, roles, and database live on staging.',
  },
  {
    phase: 'Weeks 2–6',
    name: 'Build & Review',
    summary: 'Weekly progress drops, files, and feedback.',
  },
  {
    phase: 'Handover',
    name: 'Launch & Care',
    summary: 'Production release, files, and ongoing support.',
  },
];

export function HomePage() {
  return (
    <div className="nx-home-v2">
      {/* 1. Hero + 2-Stage Workflow */}
      <section className="nx-v2-hero">
        <div className="nx-container">
          <div className="nx-v2-hero-center">
            <h1 className="nx-v2-title">
              Ship custom software without managing freelancers.
            </h1>
            <p className="nx-v2-lead">
              Submit your brief, get a dedicated engineer, and track milestones and Naira billing in
              one portal.
            </p>
            <div className="nx-v2-actions">
              <Link to="/register">
                <Button variant="primary">Create Client Account</Button>
              </Link>
              <Link to="/contact">
                <Button variant="dark-outline">Get a NGN Quote</Button>
              </Link>
            </div>
            <div className="nx-v2-trust-row">
              <span>3–8 week delivery</span>
              <span>•</span>
              <span>Dedicated engineer</span>
              <span>•</span>
              <span>Naira milestones</span>
            </div>
          </div>

          <div className="nx-grid-2" aria-label="How NEXORA connects clients and admins">
            <div className="nx-v2-pipe-card">
              <div className="nx-v2-pipe-top">
                <span className="nx-v2-role-tag is-client">1. Client Portal</span>
                <span className="nx-v2-pipe-time">Submitted</span>
              </div>
              <div className="nx-v2-pipe-heading">Logistics &amp; Fleet Tracker</div>
              <p className="nx-v2-pipe-text">
                <strong>Product_Roadmap_v2.pdf</strong> attached • Budget ₦1,450,000
              </p>
            </div>

            <div className="nx-v2-pipe-card">
              <div className="nx-v2-pipe-top">
                <span className="nx-v2-role-tag is-admin">2. Admin Review</span>
                <span className="nx-v2-pipe-time">Approved</span>
              </div>
              <div className="nx-v2-pipe-heading">Assigned to Lead Engineer</div>
              <p className="nx-v2-pipe-text">
                Scope confirmed and workspace unlocked for delivery.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Client Onboarding */}
      <section id="how-it-works" className="nx-container nx-section nx-stack-lg">
        <div className="nx-v2-section-head">
          <div>
            <span className="nx-v2-kicker">How It Works</span>
            <h2 className="nx-section-heading">Four steps from signup to launch</h2>
          </div>
          <Link to="/login">
            <Button variant="secondary" size="sm">
              Sign In →
            </Button>
          </Link>
        </div>

        <div className="nx-v2-bento">
          {ONBOARDING_STEPS.map((item) => (
            <article
              key={item.number}
              className={`nx-v2-bento-card ${item.featured ? 'is-featured' : ''}`}
            >
              <div className="nx-row-between">
                <span className="nx-v2-step-badge">{item.number}</span>
                <Link to={item.actionTo} className="nx-v2-step-cta">
                  {item.actionText} →
                </Link>
              </div>
              <div>
                <h3 className="nx-v2-card-title">{item.title}</h3>
                <p className="nx-v2-card-body">{item.body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. What We Build */}
      <section id="what-we-build" className="nx-surface-band">
        <div className="nx-container nx-section">
          <div className="nx-v2-split-layout">
            <div className="nx-v2-split-aside">
              <span className="nx-v2-kicker">What We Build</span>
              <h2 className="nx-section-heading" style={{ marginBottom: 12 }}>
                Clear Naira pricing before we start
              </h2>
              <p className="nx-muted" style={{ margin: '0 0 20px' }}>
                Fixed scopes, clear deliverables, and milestone billing in NGN.
              </p>
              <div className="nx-row" style={{ flexWrap: 'wrap' }}>
                <Link to="/services">
                  <Button variant="primary" size="sm">
                    Full Pricing
                  </Button>
                </Link>
                <Link to="/portfolio">
                  <Button variant="secondary" size="sm">
                    Past Work
                  </Button>
                </Link>
              </div>
            </div>

            <div className="nx-stack-md">
              {CAPABILITIES.map((cap) => (
                <article
                  key={cap.title}
                  className={`nx-v2-offer-card ${cap.popular ? 'is-popular' : ''}`}
                >
                  <div className="nx-row-between" style={{ marginBottom: 8 }}>
                    <div className="nx-row" style={{ gap: 8 }}>
                      <span className="nx-v2-offer-cat">{cap.category}</span>
                      {cap.popular && <span className="nx-v2-popular-tag">Most Requested</span>}
                    </div>
                    <span className="nx-v2-offer-price">{cap.price}</span>
                  </div>
                  <h3 className="nx-card-title" style={{ fontSize: '1.15rem' }}>
                    {cap.title}
                  </h3>
                  <p className="nx-muted" style={{ margin: '0 0 14px', fontSize: '0.94rem' }}>
                    {cap.description}
                  </p>
                  <div className="nx-v2-chips">
                    {cap.deliverables.map((del) => (
                      <span key={del} className="nx-v2-chip">
                        ✓ {del}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Timeline */}
      <section id="timeline" className="nx-container nx-section nx-stack-lg">
        <div>
          <span className="nx-v2-kicker">Timeline</span>
          <h2 className="nx-section-heading">From kickoff to launch</h2>
        </div>

        <div className="nx-grid-4">
          {DELIVERY_PHASES.map((p) => (
            <div key={p.phase} className="nx-v2-phase-card">
              <div className="nx-v2-phase-tag">{p.phase}</div>
              <h3 className="nx-card-title">{p.name}</h3>
              <p className="nx-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                {p.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Closing CTA */}
      <section className="nx-container" style={{ paddingTop: 8 }}>
        <div className="nx-cta-banner">
          <div className="nx-row-between">
            <div style={{ maxWidth: 520 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: '1.55rem', color: '#ffffff' }}>
                Ready to build?
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.95rem' }}>
                Create a client account, upload your brief, and let our team handle the build.
              </p>
            </div>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register">
                <Button variant="primary">Create Client Account</Button>
              </Link>
              <Link to="/contact">
                <Button variant="dark-outline">Contact Us</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}