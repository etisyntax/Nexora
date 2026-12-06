import { useState } from 'react';
import { Button, Card } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';

export function ContactPage() {
  const [inquiryType, setInquiryType] = useState('quotation');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitted(false);
    setSubmitting(true);

    const { error } = await supabase.from('public_inquiries').insert({
      inquiry_type: inquiryType,
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || null,
      message: message.trim(),
      status: 'new',
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setSubmitted(true);
    setFullName('');
    setEmail('');
    setPhone('');
    setMessage('');
  };

  return (
    <div>
      <section className="nx-surface-band">
        <div className="nx-container nx-section">
          <div style={{ maxWidth: 620 }}>
            <h1 className="nx-section-heading" style={{ fontSize: '2.1rem' }}>
              Request a quote or ask a question
            </h1>
            <p className="nx-muted" style={{ margin: '10px 0 0', fontSize: '1.02rem' }}>
              Tell us what you are building, your target timeline, and any key features. We respond
              within one business day.
            </p>
          </div>
        </div>
      </section>

      <div className="nx-container nx-section">
        <div className="nx-grid-2">
          <Card className="nx-stack-md">
            <h2 className="nx-card-title" style={{ fontSize: '1.3rem', margin: 0 }}>
              Project &amp; general inquiry
            </h2>

            {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
            {submitted && (
              <div className="nx-alert nx-alert-success">
                Inquiry received. Our team will follow up at your email address shortly.
              </div>
            )}

            <form onSubmit={handleSubmit} className="nx-stack-md">
              <div className="nx-field">
                <label className="nx-label" htmlFor="inquiry-type">
                  Inquiry type
                </label>
                <select
                  id="inquiry-type"
                  className="nx-select"
                  value={inquiryType}
                  onChange={(e) => setInquiryType(e.target.value)}
                >
                  <option value="quotation">Project Quotation</option>
                  <option value="general">General Question</option>
                </select>
              </div>

              <div className="nx-field">
                <label className="nx-label" htmlFor="contact-name">
                  Full name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  className="nx-input"
                  placeholder="e.g. Chinedu Okafor"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="nx-field">
                <label className="nx-label" htmlFor="contact-email">
                  Work or personal email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  className="nx-input"
                  placeholder="you@company.ng"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="nx-field">
                <label className="nx-label" htmlFor="contact-phone">
                  Phone or WhatsApp (optional)
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  className="nx-input"
                  placeholder="+234 803 000 0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="nx-field">
                <label className="nx-label" htmlFor="contact-message">
                  Project brief or question
                </label>
                <textarea
                  id="contact-message"
                  className="nx-textarea"
                  placeholder="Briefly describe what you want to build, key user roles, and your ideal timeline..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Inquiry'}
              </Button>
            </form>
          </Card>

          <div className="nx-stack-md" style={{ alignSelf: 'start' }}>
            <Card className="nx-stack-md">
              <h2 className="nx-card-title" style={{ margin: 0 }}>
                Direct contact
              </h2>
              <div>
                <div className="nx-small">Operations</div>
                <div style={{ fontWeight: 600 }}>Abuja &amp; Lagos, Nigeria</div>
              </div>
              <div>
                <div className="nx-small">Email</div>
                <div style={{ fontWeight: 600 }}>hello@nexora.ng</div>
              </div>
              <div>
                <div className="nx-small">Working hours</div>
                <div style={{ fontWeight: 600 }}>Monday – Friday, 9:00 AM – 6:00 PM WAT</div>
              </div>
            </Card>

            <Card className="nx-stack-sm" style={{ background: 'var(--nx-surface-tinted)' }}>
              <h3 className="nx-card-title" style={{ margin: 0, fontSize: '1rem' }}>
                Already have a scope ready?
              </h3>
              <p className="nx-small" style={{ margin: 0 }}>
                Create a free client account to attach documents, select a budget range, and track
                review status directly inside the portal.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}