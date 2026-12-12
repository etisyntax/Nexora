import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui/Primitives';

const TIMELINE = [
  {
    window: 'Days 1–3',
    title: 'Scope & fixed Naira quote',
    detail: 'We review your requirements, map user roles and screens, and send a written milestone schedule.',
  },
  {
    window: 'Week 1',
    title: 'Database & staging setup',
    detail: 'Authentication, PostgreSQL schema, and core navigation go live on staging so you can test early.',
  },
  {
    window: 'Weeks 2–6',
    title: 'Milestone builds & approvals',
    detail: 'Features ship in testable stages inside your NEXORA workspace with direct progress tracking.',
  },
  {
    window: 'Handover',
    title: 'Production launch & documentation',
    detail: 'Deployment, environment setup, walkthrough session, and post-launch support window.',
  },
];

const FAQS = [
  {
    q: 'How are projects billed?',
    a: 'All quotes and invoices are issued in Nigerian Naira (₦) and split into clear milestones—typically an initial deposit to kick off and milestone releases upon staging approval.',
  },
  {
    q: 'Who owns the source code and database?',
    a: 'You do. Upon final invoice settlement, full repository ownership, deployment credentials, and database access are handed over cleanly.',
  },
  {
    q: 'How long does a typical build take?',
    a: 'Focused internal tools and MVPs take 3–5 weeks. Multi-role client portals with custom billing and reporting workflows take 6–8 weeks.',
  },
  {
    q: 'Do you support existing React or Supabase applications?',
    a: 'Yes. We audit, fix security/RLS policies, refactor UI/UX, and ship new features on existing React, Vite, and PostgreSQL stacks.',
  },
];

export function AboutPage() {
  return (
    <div>
      <section className="nx-surface-band">
        <div className="nx-container nx-section">
          <div style={{ maxWidth: 680 }}>
            <h1 className="nx-section-heading" style={{ fontSize: '2.1rem' }}>
              Engineering with milestone visibility
            </h1>
            <p className="nx-muted" style={{ margin: '12px 0 0', fontSize: '1.04rem' }}>
              NEXORA Technologies Ltd. builds custom web applications and client portals for
              Nigerian businesses—combining disciplined React &amp; PostgreSQL engineering with a
              workspace where clients never have to guess project status.
            </p>
          </div>
        </div>
      </section>

      <div className="nx-container nx-section nx-stack-lg">
        <section className="nx-stack-md">
          <h2 className="nx-section-heading" style={{ fontSize: '1.5rem' }}>
            How we run every build
          </h2>
          <ol className="nx-timeline">
            {TIMELINE.map((item) => (
              <li key={item.title} className="nx-timeline-item">
                <span className="nx-timeline-window">{item.window}</span>
                <h3 className="nx-card-title" style={{ margin: '0 0 4px' }}>
                  {item.title}
                </h3>
                <p className="nx-muted" style={{ margin: 0, fontSize: '0.94rem' }}>
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="nx-stack-md" style={{ paddingTop: 12 }}>
          <h2 className="nx-section-heading" style={{ fontSize: '1.5rem' }}>
            Frequently asked questions
          </h2>
          <div className="nx-grid-2">
            {FAQS.map((faq) => (
              <Card key={faq.q} className="nx-stack-sm">
                <h3 className="nx-card-title" style={{ margin: 0 }}>
                  {faq.q}
                </h3>
                <p className="nx-muted" style={{ margin: 0, fontSize: '0.93rem' }}>
                  {faq.a}
                </p>
              </Card>
            ))}
          </div>
        </section>

        <div className="nx-cta-banner">
          <div className="nx-row-between">
            <div style={{ maxWidth: 540 }}>
              <h2 style={{ margin: '0 0 6px', fontSize: '1.4rem', color: 'var(--nx-text-on-dark)' }}>
                Ready to scope your build?
              </h2>
              <p style={{ margin: 0, color: 'var(--nx-text-on-dark-muted)', fontSize: '0.94rem' }}>
                Send us your requirements or create a client account to submit a project request.
              </p>
            </div>
            <div className="nx-row" style={{ flexWrap: 'wrap' }}>
              <Link to="/register">
                <Button variant="accent">Create Client Account</Button>
              </Link>
              <Link to="/contact">
                <Button variant="dark-outline">Contact Team</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}