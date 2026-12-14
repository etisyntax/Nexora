import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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

  const featured = capabilities.find((c) => c.popular);
  const others = capabilities.filter((c) => c !== featured);
  const primaryTo = start.signedIn ? start.dashboardPath : '/register';
  const primaryLabel = start.signedIn ? 'Go to my dashboard' : 'Create account';

  return (
    <div className="hm">
      <section className="hm-hero">
        <div className="hm-wrap hm-hero-inner">
          <h1 className="hm-title">
            Custom software built around your <span>business.</span>
          </h1>
          <div className="hm-hero-foot">
            <p className="hm-lead">
              Submit your project brief, get paired with a developer, and manage progress, files, and Naira
              invoices from one portal.
            </p>
            <div className="hm-actions">
              <Link to={primaryTo} className="hm-btn hm-btn-accent">{primaryLabel}</Link>
              {start.signedIn ? (
                start.isClient && (
                  <Link to="/client/requests" className="hm-btn hm-btn-line">New request</Link>
                )
              ) : (
                <Link to="/login" className="hm-btn hm-btn-line">Sign In</Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="hm-wrap hm-shot-wrap">
        <figure className="hm-shot hm-rise">
          <img
            src="/images/client-dashboard.webp"
            width="2400"
            height="1466"
            alt="The Nexora client dashboard: outstanding balance, active projects with progress bars, invoices and recent activity"
            loading="eager"
          />
        </figure>
      </div>

      <section className="hm-wrap hm-section hm-steps-section" id="how-it-works">
        <div className="hm-rise">
          <span className="hm-kicker">How it works</span>
          <h2 className="hm-h2">Four steps from signup to launch</h2>
        </div>
        <div className="hm-flow">
          {STEPS.map((item, index) => (
            <Link key={item.step} to={stepHref(item.to)} className="hm-step hm-rise" style={{ '--i': index }}>
              <div className="hm-step-head">
                <span className="hm-badge">{item.step}</span>
                {index < STEPS.length - 1 && (
                  <span className="hm-conn" aria-hidden="true">
                    <span className="hm-conn-fill" />
                    <svg className="hm-conn-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
                  </span>
                )}
              </div>
              <div className="hm-step-card">
                <span className="hm-step-title">{item.title}</span>
                <span className="hm-step-body">{item.body}</span>
                <span className="hm-step-link">{stepLabel(item)} →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="hm-band">
        <div className="hm-wrap hm-section hm-pricing">
          <div className="hm-pricing-intro hm-rise">
            <span className="hm-kicker">What we build</span>
            <h2 className="hm-h2">Clear Naira pricing before we start</h2>
            <p>Fixed scopes, clear deliverables, and milestone billing in NGN.</p>
            <div><Link to="/services" className="hm-btn hm-btn-dark">All services</Link></div>
          </div>
          <div className="hm-cards">
            {featured && (
              <article className="hm-card hm-card-featured hm-rise">
                <div className="hm-card-main">
                  <div className="hm-card-tags">
                    <span className="hm-card-cat">{featured.category}</span>
                    <span className="hm-tag">Most Requested</span>
                  </div>
                  <h3>{featured.title}</h3>
                  <p>{featured.description}</p>
                  {featured.deliverables.length > 0 && (
                    <div className="hm-chips">
                      {featured.deliverables.map((d) => <span key={d}>{d}</span>)}
                    </div>
                  )}
                </div>
                <span className="hm-price">{featured.price}</span>
              </article>
            )}
            {others.map((cap) => (
              <article key={cap.title} className="hm-card hm-rise">
                <span className="hm-card-cat">{cap.category}</span>
                <h3>{cap.title}</h3>
                <p>{cap.description}</p>
                {cap.deliverables.length > 0 && (
                  <div className="hm-chips">
                    {cap.deliverables.map((d) => <span key={d}>{d}</span>)}
                  </div>
                )}
                <span className="hm-price">{cap.price}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="hm-wrap hm-section">
        <div className="hm-rise">
          <span className="hm-kicker">Why Nexora</span>
          <h2 className="hm-h2">Built for smooth client delivery</h2>
        </div>
        <div className="hm-why">
          {WHY_NEXORA.map((item) => (
            <div key={item.title} className="hm-why-item hm-rise">
              <span className="hm-why-tag">{item.tag}</span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="hm-wrap hm-cta-section">
        <div className="hm-cta hm-rise">
          <div>
            <h2>Ready to build?</h2>
            <p>
              {start.signedIn
                ? 'Send a new brief from your portal and the team will pick it up.'
                : 'Create an account, upload your brief, and let our team handle the build.'}
            </p>
          </div>
          <div className="hm-actions">
            <Link to={start.signedIn ? start.to : '/register'} className="hm-btn hm-btn-accent">
              {start.signedIn ? start.label : 'Create account'}
            </Link>
            <Link to="/contact" className="hm-btn hm-btn-line">Contact Us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
