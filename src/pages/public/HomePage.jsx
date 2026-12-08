import { Link } from 'react-router-dom';
import { Button, StatusPill } from '../../components/ui/Primitives';

const CLIENT_STEPS = [
  {
    step: '01',
    title: 'Create your client account',
    description:
      'Sign up in under a minute to open your private Client Portal. Public sign-up is for clients; internal team and admin logins stay separate.',
    linkLabel: 'Create account →',
    to: '/register',
  },
  {
    step: '02',
    title: 'Submit your request & documents',
    description:
      'Choose a service, describe what you want built, attach supporting proposals or roadmaps, and set your budget and target deadline.',
    linkLabel: 'Submit a request →',
    to: '/client/requests',
  },
  {
    step: '03',
    title: 'Admin review & developer assignment',
    description:
      'Our admin team reviews your request, confirms the Naira budget, and assigns a specific developer from our team to build it.',
    linkLabel: 'View services →',
    to: '/services',
  },
  {
    step: '04',
    title: 'Track progress, pay & launch',
    description:
      'Follow milestone updates in your workspace, download deliverables, message your developer, and pay Naira invoices as work progresses.',
    linkLabel: 'Open projects →',
    to: '/client/projects',
  },
];

const SERVICES = [
  {
    tag: 'Web & Systems',
    title: 'Custom web applications',
    starting: 'Starting from ₦850,000',
    summary:
      'React frontends, REST APIs, and PostgreSQL databases built for internal operations, inventory, bookings, and customer workflows.',
    deliverable: 'Production deployment, source repository, and handoff docs',
  },
  {
    tag: 'Client Portals',
    title: 'Delivery & billing portals',
    starting: 'Starting from ₦1,200,000',
    summary:
      'Role-based workspaces where clients review deliverables, approve milestones, and track Naira invoices in one place.',
    deliverable: 'Role access controls, file delivery, and invoice ledger',
  },
  {
    tag: 'Post-Launch',
    title: 'Ongoing care & support',
    starting: 'Monthly retainers from ₦180,000',
    summary:
      'Bug fixes, database maintenance, feature updates, and direct engineering support after launch.',
    deliverable: 'Scheduled check-ins, support tickets, and uptime monitoring',
  },
];

const TIMELINE = [
  {
    window: 'Days 1–3',
    stage: 'Scope & estimate',
    output: 'Written scope, milestone plan, and NGN quote.',
    detail:
      'We review your brief and attached documents, lock down requirements and dates, and agree on the Naira budget before starting.',
  },
  {
    window: 'Week 1',
    stage: 'Architecture & setup',
    output: 'Staging setup, authentication, and database structure.',
    detail:
      'We set up accounts, roles, and core database tables early so you can see real progress instead of static mockups.',
  },
  {
    window: 'Weeks 2–6',
    stage: 'Iterative build & review',
    output: 'Milestone updates, uploaded files, and direct messages.',
    detail:
      'Your assigned developer updates completion progress, uploads deliverables, and answers questions right inside your project workspace.',
  },
  {
    window: 'Handover',
    stage: 'Launch & support window',
    output: 'Live release, files, and post-launch support.',
    detail:
      'We launch your build, share handover details and files, and stay available for ongoing fixes and updates.',
  },
];

export function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="nx-hero">
        <div className="nx-container nx-hero-split">
          <div>
            <h1 className="nx-hero-title">
              Custom web apps and client portals built for Nigerian businesses.
            </h1>
            <p className="nx-hero-sub">
              Create a client account, submit your project brief and roadmap, get assigned a
              dedicated developer, and track milestones and Naira invoices in one portal.
            </p>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register">
                <Button variant="primary">Create Client Account</Button>
              </Link>
              <Link to="/contact">
                <Button variant="dark-outline">Get a NGN Quote</Button>
              </Link>
            </div>
            <p className="nx-hero-meta">
              Client sign-up portal • Assigned developer per project • Naira milestone billing
            </p>
          </div>

          <div className="nx-hero-frame" aria-label="Example NEXORA client project workspace">
            <div className="nx-frame-bar">
              <span className="nx-frame-dots">
                <i />
                <i />
                <i />
              </span>
              <span className="nx-frame-url">usenexora-hq.vercel.app/client/projects/kano-pay</span>
            </div>

            <div className="nx-frame-body">
              <div className="nx-row-between" style={{ marginBottom: 14 }}>
                <div>
                  <div className="nx-frame-eyebrow">Active Client Build</div>
                  <div className="nx-frame-project">Vendor &amp; Invoice Portal</div>
                </div>
                <StatusPill status="in_progress" />
              </div>

              <div className="nx-frame-progress-wrap">
                <div className="nx-row-between" style={{ marginBottom: 6 }}>
                  <span className="nx-frame-muted">Milestone 3 of 4 — Payment Ledger</span>
                  <strong style={{ color: '#0f172a', fontSize: '0.85rem' }}>75%</strong>
                </div>
                <div className="nx-frame-track">
                  <div className="nx-frame-fill" style={{ width: '75%' }} />
                </div>
              </div>

              <div className="nx-frame-list">
                <div className="nx-frame-item">
                  <span>Role permissions &amp; RLS policies</span>
                  <span className="nx-frame-done">Approved</span>
                </div>
                <div className="nx-frame-item">
                  <span>Invoice #INV-014 (₦450,000)</span>
                  <span className="nx-frame-done">Paid</span>
                </div>
                <div className="nx-frame-item">
                  <span>Exportable receipt PDF</span>
                  <span className="nx-frame-pending">In review</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Client Steps */}
      <section id="how-it-works" className="nx-container nx-section nx-stack-lg">
        <div className="nx-row-between">
          <div>
            <h2 className="nx-section-heading">How it works for clients</h2>
            <p className="nx-muted" style={{ margin: '4px 0 0' }}>
              Follow these four steps after signing up to take a project from brief to delivery.
            </p>
          </div>
          <Link to="/login">
            <Button variant="secondary" size="sm">
              Sign In
            </Button>
          </Link>
        </div>

        <div className="nx-grid-2">
          {CLIENT_STEPS.map((item) => (
            <article key={item.step} className="nx-card nx-stack-md">
              <div className="nx-row-between">
                <span className="nx-icon-box" style={{ marginBottom: 0 }}>
                  {item.step}
                </span>
                <Link
                  to={item.to}
                  className="nx-small"
                  style={{ fontWeight: 700, color: 'var(--nx-primary)' }}
                >
                  {item.linkLabel}
                </Link>
              </div>
              <div>
                <h3 className="nx-card-title">{item.title}</h3>
                <p className="nx-muted" style={{ margin: 0, fontSize: '0.94rem' }}>
                  {item.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* What We Build */}
      <section id="what-we-build" className="nx-surface-band">
        <div className="nx-container nx-section nx-stack-lg">
          <div className="nx-row-between">
            <div>
              <h2 className="nx-section-heading">What we build</h2>
              <p className="nx-muted" style={{ margin: '4px 0 0' }}>
                Starting Naira prices and clear deliverables before work begins.
              </p>
            </div>
            <Link to="/services">
              <Button variant="secondary" size="sm">
                Full Scope &amp; Pricing →
              </Button>
            </Link>
          </div>

          <div className="nx-grid-3">
            {SERVICES.map((svc) => (
              <article key={svc.title} className="nx-service-panel">
                <div className="nx-row-between" style={{ marginBottom: 10 }}>
                  <span className="nx-service-tag">{svc.tag}</span>
                  <span className="nx-service-price">{svc.starting}</span>
                </div>
                <h3 className="nx-card-title">{svc.title}</h3>
                <p className="nx-muted" style={{ margin: '0 0 16px', fontSize: '0.94rem' }}>
                  {svc.summary}
                </p>
                <div className="nx-service-footer">
                  <span>Includes:</span> {svc.deliverable}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Delivery Timeline */}
      <section id="timeline" className="nx-container nx-section nx-stack-lg">
        <div>
          <h2 className="nx-section-heading">Delivery timeline</h2>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            What happens from your initial request through handover.
          </p>
        </div>

        <ol className="nx-timeline">
          {TIMELINE.map((item) => (
            <li key={item.stage} className="nx-timeline-item">
              <div className="nx-timeline-marker">
                <span className="nx-timeline-window">{item.window}</span>
              </div>
              <div className="nx-timeline-content">
                <div className="nx-row-between" style={{ marginBottom: 6 }}>
                  <h3 className="nx-card-title" style={{ margin: 0 }}>
                    {item.stage}
                  </h3>
                  <span className="nx-timeline-output">{item.output}</span>
                </div>
                <p className="nx-muted" style={{ margin: 0, fontSize: '0.94rem' }}>
                  {item.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA Banner */}
      <section className="nx-container" style={{ paddingTop: 16 }}>
        <div className="nx-cta-banner">
          <div className="nx-row-between">
            <div style={{ maxWidth: 560 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: '1.5rem', color: '#ffffff' }}>
                Have a project or internal tool to build?
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.95rem' }}>
                Create a client account to submit your request and documents, or reach out for a
                Naira quote.
              </p>
            </div>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register">
                <Button variant="primary">Create Client Account</Button>
              </Link>
              <Link to="/portfolio">
                <Button variant="dark-outline">See Past Work</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}