import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Primitives';

const ONBOARDING_STEPS = [
  {
    number: 'Step 01',
    title: 'Register your client workspace',
    body: 'Public registration is built exclusively for clients. Create an account in under a minute to access your private project portal—staff and admin logins are separated.',
    actionText: 'Create client account',
    actionTo: '/register',
    featured: false,
  },
  {
    number: 'Step 02',
    title: 'Submit your brief & roadmap',
    body: 'Pick a service category, outline your requirements, upload supporting proposals or roadmaps, and specify your target budget and delivery date.',
    actionText: 'Open project requests',
    actionTo: '/client/requests',
    featured: false,
  },
  {
    number: 'Step 03',
    title: 'Get paired with a dedicated developer',
    body: 'Our admin team reviews your brief, confirms the Naira scope, and assigns an internal specialist who owns your build from day one.',
    actionText: 'Browse services',
    actionTo: '/services',
    featured: false,
  },
  {
    number: 'Step 04',
    title: 'Approve milestones, pay & launch',
    body: 'Track completion percentages, message your developer directly, download deliverables, and settle Naira invoices transparently as each stage ships.',
    actionText: 'Go to my projects',
    actionTo: '/client/projects',
    featured: true,
  },
];

const CAPABILITIES = [
  {
    category: 'Web & Internal Systems',
    price: 'From ₦850,000',
    title: 'Custom Web Applications',
    description:
      'Full-stack React and PostgreSQL platforms built for inventory, bookings, operations, and customer-facing workflows.',
    deliverables: ['Production deployment', 'Full source repository', 'Handover documentation'],
    popular: false,
  },
  {
    category: 'Client Operations',
    price: 'From ₦1,200,000',
    title: 'Client Delivery & Billing Portals',
    description:
      'Role-separated portals where your customers review milestones, download files, message your team, and pay Naira invoices.',
    deliverables: ['Role-based access & RLS', 'Shared file vault', 'Automated invoice ledger'],
    popular: true,
  },
  {
    category: 'Continuous Care',
    price: 'From ₦180,000 / mo',
    title: 'Post-Launch Support & Retainers',
    description:
      'Dedicated engineering coverage for feature increments, database tuning, bug fixes, and priority support tickets.',
    deliverables: ['Priority ticket queue', 'Scheduled health checks', 'Uptime & security updates'],
    popular: false,
  },
];

const DELIVERY_PHASES = [
  {
    phase: 'Phase 1 • Days 1–3',
    name: 'Discovery & Naira Quote',
    summary: 'We review your uploaded brief, lock down screens and database structure, and issue a fixed milestone schedule.',
  },
  {
    phase: 'Phase 2 • Week 1',
    name: 'Foundation & Staging',
    summary: 'Authentication, role permissions, and core schemas go live on staging so you can test real flows early.',
  },
  {
    phase: 'Phase 3 • Weeks 2–6',
    name: 'Milestone Sprints & Reviews',
    summary: 'Features ship in structured increments with portal progress updates, file drops, and direct developer feedback.',
  },
  {
    phase: 'Phase 4 • Handover',
    name: 'Production Launch & Care',
    summary: 'Final deployment, credential handover, walkthrough session, and transition into post-launch support.',
  },
];

export function HomePage() {
  return (
    <div className="nx-home-v2">
      {/* 1. Centered Hero + Live 3-Stage Pipeline Showcase */}
      <section className="nx-v2-hero">
        <div className="nx-container">
          <div className="nx-v2-hero-center">
            <div className="nx-v2-pill">
              <span className="nx-v2-pill-dot" />
              Managed Software Engineering for Nigerian Teams
            </div>
            <h1 className="nx-v2-title">
              Ship custom software without managing freelancers.
            </h1>
            <p className="nx-v2-lead">
              Submit your project brief and roadmap in one portal. NEXORA assigns a dedicated
              engineer, tracks every milestone in real time, and keeps Naira billing crystal clear
              from kickoff to launch.
            </p>
            <div className="nx-v2-actions">
              <Link to="/register">
                <Button variant="primary">Create Free Client Account</Button>
              </Link>
              <Link to="/contact">
                <Button variant="dark-outline">Request a NGN Estimate</Button>
              </Link>
            </div>
            <div className="nx-v2-trust-row">
              <span>3–8 week typical delivery</span>
              <span>•</span>
              <span>Dedicated developer per build</span>
              <span>•</span>
              <span>Transparent Naira milestones</span>
            </div>
          </div>

          {/* 3-Column Live Agency Workflow Card */}
          <div className="nx-v2-pipeline" aria-label="How NEXORA connects clients, admins, and developers">
            <div className="nx-v2-pipe-card">
              <div className="nx-v2-pipe-top">
                <span className="nx-v2-role-tag is-client">1. Client Portal</span>
                <span className="nx-v2-pipe-time">Submitted</span>
              </div>
              <div className="nx-v2-pipe-heading">Logistics &amp; Fleet Tracker</div>
              <p className="nx-v2-pipe-text">
                Brief uploaded with <strong>Product_Roadmap_v2.pdf</strong> • Target budget ₦1,450,000
              </p>
            </div>

            <div className="nx-v2-pipe-card">
              <div className="nx-v2-pipe-top">
                <span className="nx-v2-role-tag is-admin">2. Admin Triage</span>
                <span className="nx-v2-pipe-time">Approved</span>
              </div>
              <div className="nx-v2-pipe-heading">Assigned to Lead Engineer</div>
              <p className="nx-v2-pipe-text">
                Scope verified, milestone schedule locked, and workspace unlocked for delivery.
              </p>
            </div>

            <div className="nx-v2-pipe-card is-active">
              <div className="nx-v2-pipe-top">
                <span className="nx-v2-role-tag is-dev">3. Live Build</span>
                <span className="nx-v2-pipe-pct">75% Complete</span>
              </div>
              <div className="nx-v2-pipe-heading">Milestone 3 Ready for Review</div>
              <div className="nx-v2-meter">
                <div className="nx-v2-meter-fill" style={{ width: '75%' }} />
              </div>
              <p className="nx-v2-pipe-text">
                Staging build uploaded • Invoice #INV-014 (₦450,000) verified
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Client Onboarding Bento Grid */}
      <section id="how-it-works" className="nx-container nx-section nx-stack-lg">
        <div className="nx-v2-section-head">
          <div>
            <span className="nx-v2-kicker">Client Onboarding Guide</span>
            <h2 className="nx-section-heading">Four steps from signup to live software</h2>
          </div>
          <Link to="/login">
            <Button variant="secondary" size="sm">
              Existing Client? Sign In →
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

      {/* 3. Split Capability & Naira Pricing Section */}
      <section id="what-we-build" className="nx-surface-band">
        <div className="nx-container nx-section">
          <div className="nx-v2-split-layout">
            <div className="nx-v2-split-aside">
              <span className="nx-v2-kicker">What We Build</span>
              <h2 className="nx-section-heading" style={{ marginBottom: 12 }}>
                Fixed Naira pricing with clear deliverables
              </h2>
              <p className="nx-muted" style={{ margin: '0 0 20px' }}>
                Every engagement starts with a written scope, clear milestone breakdowns, and
                transparent NGN pricing before engineering begins.
              </p>
              <div className="nx-row" style={{ flexWrap: 'wrap' }}>
                <Link to="/services">
                  <Button variant="primary" size="sm">
                    Compare Full Packages
                  </Button>
                </Link>
                <Link to="/portfolio">
                  <Button variant="secondary" size="sm">
                    View Case Studies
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

      {/* 4. 4-Column Execution Schedule */}
      <section id="timeline" className="nx-container nx-section nx-stack-lg">
        <div>
          <span className="nx-v2-kicker">Execution Cadence</span>
          <h2 className="nx-section-heading">How your project moves forward each week</h2>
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

      {/* 5. Closing Conversion Banner */}
      <section className="nx-container" style={{ paddingTop: 8 }}>
        <div className="nx-cta-banner">
          <div className="nx-row-between">
            <div style={{ maxWidth: 560 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: '1.6rem', color: '#ffffff' }}>
                Ready to turn your brief into a live product?
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.96rem' }}>
                Open your client account in seconds, upload your project requirements, and let our
                team handle the engineering.
              </p>
            </div>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register">
                <Button variant="primary">Get Started as a Client</Button>
              </Link>
              <Link to="/contact">
                <Button variant="dark-outline">Talk to Our Team</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}