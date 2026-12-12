import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Wordmark } from '../../components/brand/Wordmark';

const STEPS = [
  { title: 'Open your portal', body: 'Create a free client account in a minute.' },
  { title: 'Send the brief', body: 'Pick a service, attach your notes, set a budget.' },
  { title: 'Meet your developer', body: 'We agree the scope and assign one developer to own it.' },
  { title: 'Track, pay, launch', body: 'Follow milestones, approve the handover, settle invoices.' },
];

function Check({ color = 'var(--nx-success-text)' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function initialsOf(name = '') {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function HomePage() {
  const [testimonial, setTestimonial] = useState(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('testimonials')
      .select('id, client_name, role_title, company, quote')
      .eq('is_published', true)
      .eq('is_demo_record', false)
      .limit(1)
      .then(({ data }) => {
        if (active && data && data.length > 0) setTestimonial(data[0]);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero: what Nexora is, with the portal itself as the picture */}
      <section className="pb-dark pb-hero">
        <div className="pb-wrap pb-hero-inner">
          <div className="pb-hero-copy">
            <h1 className="pb-display pb-h1">Your software project, in plain sight.</h1>
            <p className="pb-lede">
              One developer, one portal. Every milestone, file and Naira invoice in a single place.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/register" className="pb-btn pb-btn-accent">Start a project</Link>
              <a href="#how" className="pb-btn pb-btn-line-light">How it works</a>
            </div>
          </div>

          <div className="pb-hero-visual" aria-hidden="true">
            <div className="pb-portal">
              <div className="pb-portal-top">
                <span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <Wordmark tone="dark" size={17} />
                  <span style={{ fontSize: '0.8rem', color: 'var(--nx-text-muted)' }}>Client portal</span>
                </span>
                <span className="pb-avatar" style={{ width: 30, height: 30, fontSize: '0.72rem', background: 'var(--nx-dark-line)' }}>AO</span>
              </div>
              <div className="pb-portal-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--nx-text-muted)' }}>PROJECT</div>
                    <div className="pb-h3" style={{ marginTop: 2 }}>Bakery ordering app</div>
                  </div>
                  <span className="nx-pill nx-pill-in_progress" style={{ alignSelf: 'flex-start' }}>In progress</span>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--nx-text-muted)', marginBottom: 8 }}>
                    <span>Build progress</span>
                    <span className="pb-mono" style={{ color: 'var(--nx-text)', fontWeight: 600 }}>68%</span>
                  </div>
                  <div className="pb-bar"><span style={{ width: '68%' }} /></div>
                </div>
                <div>
                  <div className="pb-milestone"><Check /><span style={{ flex: 1 }}>Scope and quote</span><small style={{ color: 'var(--nx-text-muted)' }}>Approved</small></div>
                  <div className="pb-milestone"><Check /><span style={{ flex: 1 }}>Staging build</span><small style={{ color: 'var(--nx-text-muted)' }}>Approved</small></div>
                  <div className="pb-milestone"><span className="pb-dot-now" /><strong style={{ flex: 1, fontWeight: 600 }}>Ordering and payments</strong><small style={{ color: 'var(--nx-warning-text)', fontWeight: 600 }}>Now</small></div>
                  <div className="pb-milestone"><span className="pb-dot-next" /><span style={{ flex: 1, color: 'var(--nx-text-muted)' }}>Handover</span><small style={{ color: 'var(--nx-text-muted)' }}>Next</small></div>
                </div>
              </div>
            </div>
            <div className="pb-float pb-float-invoice">
              <div style={{ flex: 1 }}>
                <div className="pb-mono" style={{ fontSize: '0.75rem', color: 'var(--nx-text-muted)' }}>INV 0042 · Milestone 2</div>
                <div className="pb-mono" style={{ fontSize: '1.2rem', fontWeight: 600, marginTop: 2 }}>₦412,500.00</div>
              </div>
              <span className="nx-pill nx-pill-paid">Paid</span>
            </div>
            <div className="pb-float pb-float-msg">
              <div style={{ color: 'var(--nx-accent)', fontWeight: 600, fontSize: '0.75rem', marginBottom: 3 }}>Tobi · your developer</div>
              Staging link is up. Try placing an order.
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="pb-section">
        <div className="pb-wrap">
          <div className="pb-head-row">
            <h2 className="pb-display pb-h2" style={{ maxWidth: 560 }}>Four moves from brief to handover.</h2>
          </div>
          <div className="pb-steps">
            {STEPS.map((step, index) => (
              <div key={step.title} className="pb-step">
                <span className="pb-step-num">0{index + 1}</span>
                <h3 className="pb-h3">{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three seats: the part only the home page shows */}
      <section className="pb-paper pb-section">
        <div className="pb-wrap">
          <div className="pb-head-row">
            <h2 className="pb-display pb-h2" style={{ maxWidth: 680 }}>One platform. Three seats at the table.</h2>
          </div>
          <div className="pb-seats">
            <div className="pb-seat">
              <div>
                <h3 className="pb-h3">The client</h3>
                <p>Sees progress, downloads files, pays invoices.</p>
              </div>
              <div className="pb-mini" aria-hidden="true">
                <div className="pb-mini-row"><span className="pb-mono">INV 0041</span><span className="nx-pill nx-pill-paid">Paid</span></div>
                <div className="pb-mini-row"><span className="pb-mono">INV 0042</span><span className="nx-pill nx-pill-pending">Verifying</span></div>
                <div className="pb-mini-row"><span className="pb-mono">INV 0043</span><span className="nx-pill">Due 20 Dec</span></div>
              </div>
            </div>
            <div className="pb-seat">
              <div>
                <h3 className="pb-h3">The developer</h3>
                <p>Posts progress and sends the handover.</p>
              </div>
              <div className="pb-mini pb-mini-dark" aria-hidden="true">
                <span className="pb-mini-label">LIVE OR STAGING URL</span>
                <div className="pb-mini-field pb-mono">https://staging.bakery.app</div>
                <span className="pb-mini-label">HANDOVER NOTES</span>
                <div className="pb-mini-field" style={{ color: 'var(--nx-text-on-dark-muted)' }}>Admin login sent. Walkthrough attached.</div>
                <span className="pb-chip" style={{ background: 'var(--nx-accent)', color: 'var(--nx-on-accent)' }}>Send handover</span>
              </div>
            </div>
            <div className="pb-seat">
              <div>
                <h3 className="pb-h3">The admin</h3>
                <p>Approves requests, assigns developers, verifies payments.</p>
              </div>
              <div className="pb-mini" aria-hidden="true">
                <div className="pb-mini-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontWeight: 600 }}>Clinic booking portal</strong>
                    <span className="nx-pill nx-pill-new">New</span>
                  </div>
                  <span className="pb-mono" style={{ color: 'var(--nx-text-muted)' }}>₦850,000</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <span className="pb-chip" style={{ background: 'var(--nx-dark)', color: 'var(--nx-text-on-dark)' }}>Approve and assign</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services: one line, the detail lives on the Services page */}
      <section className="pb-section" style={{ paddingBottom: testimonial ? 104 : 0 }}>
        <div className="pb-wrap">
          <div className="pb-strip">
            <div>
              <h2 className="pb-h3" style={{ fontSize: '1.7rem' }}>Websites, web apps, portals and mobile apps.</h2>
              <p style={{ margin: '6px 0 0', color: 'var(--nx-text-muted)' }}>
                Priced in Naira, from <span className="pb-mono" style={{ color: 'var(--nx-text)', fontWeight: 600 }}>₦550,000</span>.
              </p>
            </div>
            <Link to="/services" className="pb-btn pb-btn-line">See services</Link>
          </div>
        </div>
      </section>

      {/* Testimonial, only when one is published */}
      {testimonial && (
        <section className="pb-dark" style={{ background: 'var(--nx-dark-elevated)' }}>
          <div className="pb-wrap pb-section">
            <figure className="pb-quote" style={{ margin: '0 auto' }}>
              <svg width="44" height="34" viewBox="0 0 44 34" aria-hidden="true">
                <path d="M0 34V20C0 9 6 2 17 0l2 5c-6 2-9 6-9 12h8v17zm25 0V20c0-11 6-18 17-20l2 5c-6 2-9 6-9 12h8v17z" fill="var(--nx-accent)" />
              </svg>
              <blockquote>{testimonial.quote}</blockquote>
              <figcaption style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span className="pb-avatar">{initialsOf(testimonial.client_name)}</span>
                <span>
                  <strong style={{ display: 'block' }}>{testimonial.client_name}</strong>
                  <span style={{ fontSize: '0.9rem', color: '#9fb0a6' }}>
                    {[testimonial.role_title, testimonial.company].filter(Boolean).join(', ')}
                  </span>
                </span>
              </figcaption>
            </figure>
          </div>
        </section>
      )}

      {/* Closing call to action */}
      <section className="pb-section">
        <div className="pb-wrap">
          <div className="pb-cta">
            <div style={{ maxWidth: 620 }}>
              <h2 className="pb-display pb-h2">Got a brief? Send it tonight.</h2>
              <p>Open an account, upload your notes, get a scoped Naira quote.</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/register" className="pb-btn pb-btn-dark">Create client account</Link>
              <Link to="/contact" className="pb-btn pb-btn-cta-line">Talk to us first</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
