import { Link } from 'react-router-dom';
import { Button, StatusPill } from '../../components/ui/Primitives';

const CLIENT_STEPS = [
  {
    step: '01',
    title: 'Create your client account',
    description:
      'Sign up in under a minute to open your private Client Portal. Public registration is built specifically for clients—internal NEXORA staff and admins use separate team credentials.',
    ctaLabel: 'Create Account',
    ctaTo: '/register',
  },
  {
    step: '02',
    title: 'Submit your brief, proposal & roadmap',
    description:
      'Go to My Requests, pick a service category, describe what you want built, attach supporting documents or roadmaps, and share your target budget and deadline.',
    ctaLabel: 'Go to Requests',
    ctaTo: '/client/requests',
  },
  {
    step: '03',
    title: 'Admin review & developer assignment',
    description:
      'Watch your request status move from Submitted to Pending for Approval / Seen as our admin team reviews your scope, finalizes terms, and assigns a dedicated developer.',
    ctaLabel: 'Explore Services',
    ctaTo: '/services',
  },
  {
    step: '04',
    title: 'Track milestones, pay & launch',
    description:
      'Open your project workspace to monitor completion percentages, download deliverables, message your developer directly, and submit Naira invoice payments.',
    ctaLabel: 'View My Projects',
    ctaTo: '/client/projects',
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
      'Role-based workspaces where clients review deliverables, approve milestones, and track Naira invoices without chasing email threads.',
    deliverable: 'Role access controls, file delivery, and invoice ledger',
  },
  {
    tag: 'Post-Launch',
    title: 'Ongoing care & support',
    starting: 'Monthly retainers from ₦180,000',
    summary:
      'Bug fixes, database maintenance, feature increments, and direct engineering response once your application is live.',
    deliverable: 'Scheduled check-ins, priority tickets, and uptime monitoring',
  },
];

const TIMELINE = [
  {
    window: 'Days 1–3',
    stage: 'Scope & estimate',
    output: 'Written scope, fixed milestone schedule, and NGN quote.',
    detail:
      'You share what you need to build. We lock down user roles, screens, database tables, and exact delivery dates before work starts.',
  },
  {
    window: 'Week 1',
    stage: 'Architecture & setup',
    output: 'Working staging environment, auth, and database schema.',
    detail:
      'We set up authentication, PostgreSQL tables, and core navigation first so you can click through real pages early—not static mockups.',
  },
  {
    window: 'Weeks 2–6',
    stage: 'Iterative build & review',
    output: 'Milestone demos, file uploads, and stage sign-offs.',
    detail:
      'Each milestone ships to staging for your review. You approve completed work in the portal and track remaining balances clearly.',
  },
  {
    window: 'Handover',
    stage: 'Launch & support window',
    output: 'Live production release, walkthrough, and support access.',
    detail:
      'We deploy to production, verify environment settings, hand over credentials and documentation, and stay on for post-launch fixes.',
  },
];

export function HomePage() {
  return (
    <div>
      {/* Hero with Browser-Framed Portal Preview */}
      <section className="nx-hero">
        <div className="nx-container nx-hero-split">
          <div>
            <span className="nx-hero-pill">Client Onboarding &amp; Delivery Portal</span>
            <h1 className="nx-hero-title">
              Custom web apps and client portals built for Nigerian businesses.
            </h1>
            <p className="nx-hero-sub">
              Most projects ship in 3 to 8 weeks. Create a client account, submit your project
              brief and roadmap, review milestones with your assigned developer, and track Naira
              invoices in one place.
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
              Client self-signup portal • Dedicated developer assignment • Milestone-based NGN billing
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

      {/* Step-by-Step Client Guide */}
      <section className="nx-container nx-section nx-stack-lg">
        <div className="nx-row-between">
          <div>
            <h2 className="nx-section-heading">How to get started as a client</h2>
            <p className="nx-muted" style={{ margin: '4px 0 0' }}>
              Follow these four steps once you sign up—from submitting your brief to launching your
              product.
            </p>
          </div>
          <Link to="/login">
            <Button variant="secondary" size="sm">
              Already have an account? Sign In
            </Button>
          </Link>
        </div>

        <div className="nx-grid-2">
          {CLIENT_STEPS.map((item) => (
            <article key={item.step} className="nx-card nx-card-hover nx-stack-md">
              <div className="nx-row-between">
                <span className="nx-icon-box" style={{ marginBottom: 0 }}>
                  {item.step}
                </span>
                <Link to={item.ctaTo} className="nx-small" style={{ fontWeight: 700, color: 'var(--nx-primary)' }}>
                  {item.ctaLabel} →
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

      {/* What We Build + Starting Pricing */}
      <section className="nx-surface-band">
        <div className="nx-container nx-section nx-stack-lg">
          <div className="nx-row-between">
            <div>
              <h2 className="nx-section-heading">What we build</h2>
              <p className="nx-muted" style={{ margin: '4px 0 0' }}>
                Clear starting prices in Naira and concrete deliverables before you commit.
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

      {/* Connected Delivery Timeline */}
      <section className="nx-container nx-section nx-stack-lg">
        <div>
          <h2 className="nx-section-heading">Delivery timeline</h2>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            What happens from your initial brief to production launch, and what you receive at each step.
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

      {/* Direct Action Band */}
      <section className="nx-container" style={{ paddingTop: 16 }}>
        <div className="nx-cta-banner">
          <div className="nx-row-between">
            <div style={{ maxWidth: 560 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: '1.5rem', color: '#ffffff' }}>
                Have a workflow or internal tool to ship?
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.95rem' }}>
                Open a client account to submit a project brief and roadmap, or message us directly
                for a tailored Naira estimate.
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