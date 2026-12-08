import { Link } from 'react-router-dom';
import { Button, StatusPill } from '../../components/ui/Primitives';

const JOURNEY_STEPS = [
  {
    step: '1',
    title: 'Create your account',
    description:
      'Sign up in under a minute to open your private Client Portal. Team logins are kept separate.',
    linkLabel: 'Create account →',
    to: '/register',
    highlight: false,
  },
  {
    step: '2',
    title: 'Share your brief',
    description:
      'Pick a service, describe what you want, attach roadmaps, and tell us your budget and deadline.',
    linkLabel: 'Go to requests →',
    to: '/client/requests',
    highlight: false,
  },
  {
    step: '3',
    title: 'Meet your developer',
    description:
      'Our admin team reviews your scope, finalizes terms, and assigns a dedicated developer to you.',
    linkLabel: 'Explore services →',
    to: '/services',
    highlight: false,
  },
  {
    step: '4',
    title: 'Track, pay & launch',
    description:
      'Watch progress, download deliverables, message your developer, and pay Naira invoices as you go.',
    linkLabel: 'View my projects →',
    to: '/client/projects',
    highlight: true,
  },
];

const SERVICES = [
  {
    tag: 'Web & Systems',
    badge: null,
    title: 'Custom web applications',
    starting: 'From ₦850,000',
    summary:
      'React frontends, REST APIs and PostgreSQL databases for operations, inventory, bookings and customer workflows.',
    deliverable: 'Production deployment, source repository and handoff docs',
  },
  {
    tag: 'Client Portals',
    badge: 'Most Popular',
    title: 'Delivery & billing portals',
    starting: 'From ₦1,200,000',
    summary:
      'Role-based workspaces where clients review deliverables, approve milestones and track invoices without chasing email threads.',
    deliverable: 'Role access controls, file delivery and invoice ledger',
  },
  {
    tag: 'Post-Launch',
    badge: null,
    title: 'Ongoing care & support',
    starting: 'Monthly from ₦180,000',
    summary:
      'Bug fixes, database maintenance, feature increments and direct engineering response once you’re live.',
    deliverable: 'Scheduled check-ins, priority tickets and uptime monitoring',
  },
];

const TIMELINE_STAGES = [
  {
    window: 'DAYS 1 TO 3',
    stage: 'Scope & estimate',
    detail: 'Written scope, fixed milestone schedule and NGN quote.',
    widthPercent: 18,
  },
  {
    window: 'WEEK 1',
    stage: 'Architecture & setup',
    detail: 'A working staging site with sign-in and database.',
    widthPercent: 28,
  },
  {
    window: 'WEEKS 2 TO 6',
    stage: 'Iterative build & review',
    detail:
      'Each milestone ships to staging. You approve work in the portal, with demos, file uploads and stage sign-offs, and see remaining balances clearly.',
    widthPercent: 78,
  },
  {
    window: 'HANDOVER',
    stage: 'Launch & support',
    detail: 'Live release, walkthrough and support access.',
    widthPercent: 34,
  },
];

export function HomePage() {
  return (
    <div>
      {/* Hero with Browser-Framed Workspace & Developer Card */}
      <section className="nx-hero">
        <div className="nx-container nx-hero-split">
          <div>
            <span className="nx-hero-welcome">
              <i className="nx-hero-dot" />
              Welcome! Let’s build something great together
            </span>
            <h1 className="nx-hero-title">
              Your idea, built by a team that’s with you every step.
            </h1>
            <p className="nx-hero-sub">
              Custom web apps and client portals for Nigerian businesses. Most projects ship in 3 to 8
              weeks, with one dedicated developer and Naira billing you can follow.
            </p>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register">
                <Button variant="primary">Create your free account</Button>
              </Link>
              <Link to="/contact">
                <Button variant="dark-outline">Get a NGN quote</Button>
              </Link>
            </div>
            <p className="nx-hero-meta">
              Sign-up takes under a minute. No commitment until you approve your quote.
            </p>
          </div>

          <div className="nx-hero-frame" aria-label="Example NEXORA client project workspace">
            <div className="nx-frame-bar">
              <span className="nx-frame-dots">
                <i />
                <i />
                <i />
              </span>
              <span className="nx-frame-url">
                usenexora-hq.vercel.app/client/projects/kano-pay
              </span>
            </div>

            <div className="nx-frame-body">
              <div className="nx-row-between" style={{ marginBottom: 12 }}>
                <div>
                  <div className="nx-frame-eyebrow">Active Client Build</div>
                  <div className="nx-frame-project">Vendor &amp; Invoice Portal</div>
                </div>
                <StatusPill status="in_progress" />
              </div>

              <div className="nx-frame-progress-wrap">
                <div className="nx-row-between" style={{ marginBottom: 6 }}>
                  <span className="nx-frame-muted">Milestone 3 of 4: Payment Ledger</span>
                  <strong style={{ color: '#0f172a', fontSize: '0.85rem' }}>75%</strong>
                </div>
                <div className="nx-frame-track">
                  <div className="nx-frame-fill" style={{ width: '75%' }} />
                </div>
              </div>

              <div className="nx-frame-dev-note">
                <div className="nx-frame-dev-label">Your developer</div>
                <p className="nx-frame-dev-text">
                  “Milestone 3 is ready for your review. Take a look when you’re free!”
                </p>
              </div>

              <div className="nx-frame-list">
                <div className="nx-frame-item">
                  <span>Invoice #INV-014 (₦450,000)</span>
                  <span className="nx-frame-done">Paid</span>
                </div>
                <div className="nx-frame-item">
                  <span>Exportable receipt PDF</span>
                  <span className="nx-frame-pending">In review</span>
                </div>
              </div>

              <div className="nx-frame-receipt">
                <span className="nx-frame-receipt-badge">Payment received</span>
                <strong>₦450,000 · INV-014</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Client Journey Band */}
      <section id="how-it-works" className="nx-journey-band">
        <div className="nx-container nx-section nx-stack-lg">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto' }}>
            <div className="nx-eyebrow-center">YOUR JOURNEY</div>
            <h2 className="nx-section-heading nx-heading-light">
              From first hello to launch day in four steps
            </h2>
            <p className="nx-journey-sub">
              Each step leads straight into the next, and we guide you through all of them.
            </p>
          </div>

          <div className="nx-steps-grid">
            {JOURNEY_STEPS.map((item, idx) => (
              <div key={item.step} className="nx-step-col">
                <div className="nx-step-connector-row">
                  <span
                    className={`nx-step-num ${item.highlight ? 'is-highlight' : ''}`}
                  >
                    {item.step}
                  </span>
                  {idx < JOURNEY_STEPS.length - 1 && (
                    <span className="nx-step-line" aria-hidden="true" />
                  )}
                </div>

                <article
                  className={`nx-step-card ${item.highlight ? 'is-highlight' : ''}`}
                >
                  <h3 className="nx-step-title">{item.title}</h3>
                  <p className="nx-step-desc">{item.description}</p>
                  <Link
                    to={item.to}
                    className={`nx-step-link ${item.highlight ? 'is-highlight' : ''}`}
                  >
                    {item.linkLabel}
                  </Link>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What We Build + Naira Pricing */}
      <section id="what-we-build" className="nx-surface-band">
        <div className="nx-container nx-section nx-stack-lg">
          <div className="nx-row-between">
            <div>
              <div className="nx-eyebrow-accent">WHAT WE BUILD</div>
              <h2 className="nx-section-heading">Clear Naira prices before you commit</h2>
            </div>
            <Link to="/services">
              <Button variant="secondary" size="sm">
                Full scope &amp; pricing →
              </Button>
            </Link>
          </div>

          <div className="nx-grid-3">
            {SERVICES.map((svc) => (
              <article
                key={svc.title}
                className={`nx-service-panel ${svc.badge ? 'is-featured' : ''}`}
              >
                <div>
                  <div className="nx-row-between" style={{ marginBottom: 12 }}>
                    <span className="nx-service-tag">{svc.tag}</span>
                    {svc.badge && (
                      <span className="nx-popular-badge">{svc.badge}</span>
                    )}
                  </div>
                  <h3 className="nx-card-title" style={{ fontSize: '1.15rem' }}>
                    {svc.title}
                  </h3>
                  <div className="nx-service-price-big">{svc.starting}</div>
                  <p className="nx-muted" style={{ margin: '0 0 16px', fontSize: '0.94rem' }}>
                    {svc.summary}
                  </p>
                </div>
                <div className="nx-service-footer">
                  <span>Includes:</span> {svc.deliverable}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Proportional Delivery Timeline */}
      <section id="timeline" className="nx-container nx-section nx-stack-lg">
        <div>
          <div className="nx-eyebrow-accent">DELIVERY TIMELINE</div>
          <h2 className="nx-section-heading">You’ll always know what’s next</h2>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            Bars are sized to how long each stage usually takes.
          </p>
        </div>

        <div className="nx-bars-list">
          {TIMELINE_STAGES.map((stage) => (
            <div key={stage.stage} className="nx-bar-row">
              <div className="nx-bar-meta">
                <div className="nx-bar-window">{stage.window}</div>
                <div className="nx-bar-title">{stage.stage}</div>
              </div>
              <div className="nx-bar-track-wrap">
                <div
                  className="nx-bar-fill"
                  style={{ width: `${stage.widthPercent}%` }}
                >
                  <span>{stage.detail}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Warm Closing Action Band */}
      <section className="nx-container" style={{ paddingTop: 12 }}>
        <div className="nx-cta-banner">
          <div className="nx-row-between">
            <div style={{ maxWidth: 560 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: '1.6rem', color: '#ffffff' }}>
                Have a workflow or internal tool to ship?
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.96rem' }}>
                Open a free client account to share your brief, or message us directly for a
                tailored Naira estimate. We’d love to hear your idea.
              </p>
            </div>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register">
                <Button variant="primary">Create client account</Button>
              </Link>
              <Link to="/portfolio">
                <Button variant="dark-outline">See past work</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}