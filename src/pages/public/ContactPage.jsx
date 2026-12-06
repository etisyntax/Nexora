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
    <div className="nx-container nx-section">
      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <h1 className="nx-card-title" style={{ fontSize: '1.5rem' }}>
            Request a quote or ask a question
          </h1>

          {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
          {submitted && (
            <div className="nx-alert nx-alert-success">
              Inquiry received. Our team will follow up shortly.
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
                <option value="quotation">Quotation</option>
                <option value="general">General</option>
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
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="contact-email">
                Email address
              </label>
              <input
                id="contact-email"
                type="email"
                className="nx-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="contact-phone">
                Phone (optional)
              </label>
              <input
                id="contact-phone"
                type="tel"
                className="nx-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="contact-message">
                Message
              </label>
              <textarea
                id="contact-message"
                className="nx-textarea"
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

        <Card className="nx-stack-md" style={{ alignSelf: 'start' }}>
          <h2 className="nx-card-title">Contact details</h2>
          <div>
            <div className="nx-small">Address</div>
            <div>Lagos, Nigeria</div>
          </div>
          <div>
            <div className="nx-small">Email</div>
            <div>hello@nexora.ng</div>
          </div>
          <div>
            <div className="nx-small">Phone</div>
            <div>+234 (0) 800 000 0000</div>
          </div>
        </Card>
      </div>
    </div>
  );
}