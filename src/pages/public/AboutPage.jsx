import { Link } from 'react-router-dom';
import { useStartProject } from '../../lib/useStartProject';

// Phases only, no dates: every project gets its own timeline in the written scope.
const PHASES = [
  {
    title: 'Scope and Naira quote',
    detail: 'We map the users, screens and milestones, then send a written scope and quote.',
  },
  {
    title: 'Staging goes live',
    detail: 'Logins, the database and core screens go up on staging so you can test early.',
  },
  {
    title: 'Milestone builds',
    detail: 'Features ship in testable stages. You approve each one in your portal.',
  },
  {
    title: 'Launch and handover',
    detail: 'Deployment, a walkthrough, documentation and a support window after launch.',
  },
];

const PRINCIPLES = [
  {
    title: 'One owner per build',
    body: 'One developer owns your project from staging to launch.',
    icon: 'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  },
  {
    title: 'Nothing hidden',
    body: 'Progress, files, messages and invoices live in your portal.',
    icon: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  },
  {
    title: 'You own the code',
    body: 'At handover the repository, logins and database become yours.',
    icon: 'M15.5 7.5 21 2M18.5 4.5l3 3M11.4 11.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0 4.1-4.1',
  },
];

const STACK = ['React', 'Vite', 'Supabase', 'PostgreSQL', 'Vercel'];

export function AboutPage() {
  const start = useStartProject();
  return (
    <div>
      <section className="pb-dark">
        <div className="pb-wrap" style={{ paddingTop: 104, paddingBottom: 112 }}>
          <div className="pb-head-row" style={{ marginBottom: 0 }}>
            <h1 className="pb-display pb-h1" style={{ maxWidth: 760 }}>We build in the open, one milestone at a time.</h1>
            <p className="pb-lede" style={{ maxWidth: 400 }}>You see the work as it happens, not just when it is finished.</p>
          </div>
        </div>
      </section>

      <section className="pb-section">
        <div className="pb-wrap">
          <h2 className="pb-display pb-h2" style={{ marginBottom: 40 }}>How a build runs</h2>
          <div className="pb-timeline">
            {PHASES.map((phase, index) => (
              <div key={phase.title} className="pb-tl">
                <span className="pb-tl-num">0{index + 1}</span>
                <div>
                  <h3 className="pb-h3">{phase.title}</h3>
                  <p>{phase.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-paper pb-section">
        <div className="pb-wrap pb-cards-3" style={{ gap: 48 }}>
          {PRINCIPLES.map((item) => (
            <div key={item.title} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--nx-dark)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={item.icon} />
              </svg>
              <h3 className="pb-h3" style={{ fontSize: '1.6rem' }}>{item.title}</h3>
              <p style={{ margin: 0, color: 'var(--nx-text-muted)', lineHeight: 1.6 }}>{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="pb-section">
        <div className="pb-wrap" style={{ display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.08em', color: 'var(--nx-text-muted)', marginBottom: 14 }}>
              BUILT ON
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {STACK.map((tool) => (
                <span key={tool} className="pb-stack-chip">{tool}</span>
              ))}
            </div>
          </div>
          <Link to={start.to} className="pb-btn pb-btn-accent">{start.label}</Link>
        </div>
      </section>
    </div>
  );
}
