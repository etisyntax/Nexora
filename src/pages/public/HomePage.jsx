import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Primitives';
import { useStartProject } from '../../lib/useStartProject';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';

const STEPS = [
  {
    step: '01',
    title: 'Create your account',
    body: 'Sign up in seconds to open your private client portal.',
    linkLabel: 'Register',
    to: '/register',
  },
  {
    step: '02',
    title: 'Send your brief',
    body: 'Pick a service, upload your roadmap, and set your budget.',
    linkLabel: 'New request',
    to: '/client/requests',
  },
  {
    step: '03',
    title: 'Get matched',
    body: 'We review your scope and assign a dedicated developer.',
    linkLabel: 'Services',
    to: '/services',
  },
  {
    step: '04',
    title: 'Track, pay & launch',
    body: 'Follow progress, download files, and pay invoices in one place.',
    linkLabel: 'My projects',
    to: '/client/projects',
  },
];

const CAPABILITIES = [
  {
    category: 'Web & Mobile',
    price: 'From ₦550,000',
    title: 'Web Development',
    description: 'Clean, responsive websites built for speed and everyday business growth.',
    deliverables: ['Responsive build', 'Live deployment', 'Handoff docs'],
    popular: false,
  },
  {
    category: 'Mobile Engineering',
    price: 'From ₦1,500,000',
    title: 'Mobile App Development',
    description: 'Android & iOS apps with milestone builds and structured release handoffs.',
    deliverables: ['Mobile build', 'Release notes', 'Source & handoff'],
    popular: false,
  },
  {
    category: 'Web & Cloud Platform',
    price: 'From ₦850,000',
    title: 'Web & Cloud Systems',
    description: 'React & PostgreSQL platforms for operations, bookings, and workflows.',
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

const WHY_NEXORA = [
  {
    tag: 'Direct Ownership',
    title: 'One dedicated developer',
    body: 'No chasing random freelancers. Our admin team pairs your project with a vetted engineer who owns the build.',
  },
  {
    tag: 'Full Visibility',
    title: 'One shared workspace',
    body: 'Track completion progress, download deliverables, and message your developer directly without scattered chats.',
  },
  {
    tag: 'Clear Billing',
    title: 'Transparent Naira invoices',
    body: 'View agreed budgets, pay milestone invoices in NGN, and keep every payment receipt organized in your portal.',
  },
];

// The cards above are the look for each kind of service. Live titles,
// descriptions and prices come from the services table, so the home page
// always matches the Services page and what the admin sets.
const KIND_TESTS = [
  { test: /mobile|android|ios/i, title: 'Mobile App Development' },
  { test: /portal|billing|delivery/i, title: 'Client & Billing Portals' },
  { test: /cloud|platform|system/i, title: 'Web & Cloud Systems' },
  { test: /support|care|retainer|maintenance/i, title: 'Support & Retainers' },
  { test: /web/i, title: 'Web Development' },
];

function toCapability(service) {
  const kind = KIND_TESTS.find((k) => k.test.test(service.title || ''));
  const look = CAPABILITIES.find((c) => c.title === kind?.title);
  const monthly = /support|care|retainer|maintenance/i.test(service.title || '');
  return {
    category: look?.category || 'Service',
    price: service.starting_price != null ? `From ${formatNaira(service.starting_price).replace(/\.00$/, '')}${monthly ? ' / mo' : ''}` : 'Quoted per project',
    title: service.title,
    description: service.summary || look?.description || '',
    deliverables: look?.deliverables || [],
    popular: kind?.title === 'Client & Billing Portals',
  };
}

export function HomePage() {
  const start = useStartProject();
  // Client portal links: visitors sign up first, team members go to their own dashboard.
  const stepHref = (to) => {
    if (to === '/register') return start.signedIn ? start.dashboardPath : to;
    if (!to.startsWith('/client')) return to;
    if (!start.signedIn) return '/register';
    return start.isClient ? to : start.dashboardPath;
  };
  const stepLabel = (item) => (item.to === '/register' && start.signedIn ? 'Your dashboard' : item.linkLabel);
  const [capabilities, setCapabilities] = useState(CAPABILITIES);

  useEffect(() => {
    let active = true;
    supabase
      .from('services')
      .select('id, title, summary, starting_price')
      .eq('is_active', true)
      .order('starting_price', { ascending: true })
      .then(({ data, error }) => {
        if (active && !error && data && data.length > 0) setCapabilities(data.map(toCapability));
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="nx-home-v2">
      {/* 1. Clean Hero */}
      <section className="nx-v2-hero" style={{ padding: '72px 0' }}>
        <div className="nx-container">
          <div className="nx-v2-hero-center" style={{ marginBottom: 0 }}>
            <h1 className="nx-v2-title">
              Custom software built around your business.
            </h1>
            <p className="nx-v2-lead">
              Submit your project brief, get paired with a developer, and manage progress, files,
              and Naira invoices from one portal.
            </p>
            <div className="nx-v2-actions">
              {start.signedIn ? (
                <>
                  <Link to={start.dashboardPath}>
                    <Button variant="accent">Go to my dashboard</Button>
                  </Link>
                  {start.isClient && (
                    <Link to="/client/requests">
                      <Button variant="dark-outline">New request</Button>
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <Link to="/register">
                    <Button variant="accent">Create Client Account</Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="dark-outline">Sign In</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. How It Works — Sequential Animated Flow */}
      <section id="how-it-works" className="nx-container nx-section nx-stack-lg">
        <div className="nx-v2-section-head">
          <div>
            <span className="nx-v2-kicker">How It Works</span>
            <h2 className="nx-section-heading">Four steps from signup to launch</h2>
          </div>
        </div>

        <div className="nx-flow-track">
          {STEPS.map((item, index) => (
            <div
              key={item.step}
              className="nx-flow-node"
              style={{ '--step-index': index }}
            >
              <div className="nx-flow-head">
                <span className="nx-flow-badge">{item.step}</span>
                {index < STEPS.length - 1 && (
                  <div className="nx-flow-connector" aria-hidden="true">
                    <span className="nx-flow-connector-fill" />
                    <span className="nx-flow-arrow">→</span>
                  </div>
                )}
              </div>

              <article className="nx-flow-card">
                <div>
                  <h3 className="nx-v2-card-title">{item.title}</h3>
                  <p className="nx-v2-card-body">{item.body}</p>
                </div>
                <Link to={stepHref(item.to)} className="nx-v2-step-cta">
                  {stepLabel(item)} →
                </Link>
              </article>
            </div>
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
              <p className="nx-muted" style={{ margin: 0 }}>
                Fixed scopes, clear deliverables, and milestone billing in NGN.
              </p>
            </div>

            <div className="nx-stack-md">
              {capabilities.map((cap) => (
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
                    {cap.deliverables.length > 0 && cap.deliverables.map((del) => (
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

      {/* 4. Why NEXORA */}
      <section className="nx-container nx-section nx-stack-lg">
        <div>
          <span className="nx-v2-kicker">Why NEXORA</span>
          <h2 className="nx-section-heading">Built for smooth client delivery</h2>
        </div>

        <div className="nx-grid-3">
          {WHY_NEXORA.map((item) => (
            <div key={item.title} className="nx-v2-phase-card">
              <div className="nx-v2-phase-tag">{item.tag}</div>
              <h3 className="nx-card-title">{item.title}</h3>
              <p className="nx-muted" style={{ margin: 0, fontSize: '0.92rem' }}>
                {item.body}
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
              <h2 style={{ margin: '0 0 8px', fontSize: '1.55rem', color: 'var(--nx-text-on-dark)' }}>
                Ready to build?
              </h2>
              <p style={{ margin: 0, color: 'var(--nx-text-on-dark-muted)', fontSize: '0.95rem' }}>
                {start.signedIn
                  ? 'Send a new brief from your portal and the team will pick it up.'
                  : 'Create a client account, upload your brief, and let our team handle the build.'}
              </p>
            </div>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to={start.signedIn ? start.to : '/register'}>
                <Button variant="accent">{start.signedIn ? start.label : 'Create Client Account'}</Button>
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