import { Card } from '../../components/ui/Primitives';

const STEPS = [
  { step: 'Step 1', title: 'Request' },
  { step: 'Step 2', title: 'Review' },
  { step: 'Step 3', title: 'Build' },
  { step: 'Step 4', title: 'Handover' },
];

const STANDARDS = [
  {
    title: 'Clarity',
    description: 'Clear milestones, upfront scope, and transparent status updates at every stage.',
  },
  {
    title: 'Reliability',
    description: 'Predictable delivery schedules, clean engineering, and dependable systems.',
  },
  {
    title: 'Security',
    description: 'Role-based access control, protected records, and disciplined operational workflows.',
  },
];

export function AboutPage() {
  return (
    <div className="nx-container nx-section nx-stack-lg">
      <Card>
        <h1 className="nx-card-title" style={{ fontSize: '1.6rem' }}>
          About NEXORA
        </h1>
        <p className="nx-muted" style={{ marginBottom: 0 }}>
          NEXORA Technologies Ltd. partners with growing businesses to design, build, and maintain
          custom software, web platforms, and digital workflows.
        </p>
      </Card>

      <section className="nx-stack-md">
        <h2 style={{ margin: 0 }}>Our delivery process</h2>
        <div className="nx-grid-4">
          {STEPS.map((item) => (
            <Card key={item.step}>
              <div className="nx-small">{item.step}</div>
              <h3 className="nx-card-title" style={{ marginTop: 4 }}>
                {item.title}
              </h3>
            </Card>
          ))}
        </div>
      </section>

      <section className="nx-stack-md">
        <h2 style={{ margin: 0 }}>Team standards</h2>
        <div className="nx-grid-3">
          {STANDARDS.map((item) => (
            <Card key={item.title}>
              <h3 className="nx-card-title">{item.title}</h3>
              <p className="nx-muted" style={{ marginBottom: 0 }}>
                {item.description}
              </p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}