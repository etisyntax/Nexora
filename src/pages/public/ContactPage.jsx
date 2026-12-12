import { useState } from 'react';
import { supabase } from '../../lib/supabase';

const TYPES = [
  { value: 'quotation', label: 'Project quotation' },
  { value: 'general', label: 'General question' },
];

function ContactItem({ icon, label, value }) {
  return (
    <div className="pb-contact-item">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--nx-accent)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icon} />
      </svg>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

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

  const isQuote = inquiryType === 'quotation';

  return (
    <div className="pb-wrap pb-contact">
      <div className="pb-contact-side">
        <h1 className="pb-display pb-h1" style={{ fontSize: 'clamp(2.4rem, 5vw, 3.8rem)' }}>
          Tell us what you want to build.
        </h1>
        <p className="pb-lede">A quick note or a full brief, either works.</p>
        <div className="pb-contact-card">
          <ContactItem icon="M4 4h16v16H4zM4 6l8 7 8-7" label="Email" value="hello@nexora.ng" />
          <ContactItem
            icon="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"
            label="Based in"
            value="Abuja and Lagos, Nigeria"
          />
          <ContactItem
            icon="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2"
            label="Hours"
            value="Mon to Fri, 9am to 6pm WAT"
          />
        </div>
      </div>

      <form className="pb-form" onSubmit={handleSubmit}>
        <div className="pb-field">
          <span id="inquiry-type-label">What is this about?</span>
          <div className="pb-segment" role="group" aria-labelledby="inquiry-type-label">
            {TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                aria-pressed={inquiryType === type.value}
                className={inquiryType === type.value ? 'is-active' : ''}
                onClick={() => setInquiryType(type.value)}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pb-pair">
          <label className="pb-field">
            Full name
            <input className="pb-input" type="text" required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </label>
          <label className="pb-field">
            Email address
            <input className="pb-input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        </div>

        <label className="pb-field">
          <span>Phone <small>optional</small></span>
          <input className="pb-input" type="tel" autoComplete="tel" placeholder="+234" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>

        <label className="pb-field">
          {isQuote ? 'Project brief' : 'Your question'}
          <textarea
            className="pb-input"
            rows={6}
            required
            placeholder={isQuote ? 'What you want to build and who will use it' : 'Ask us anything'}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </label>

        {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
        {submitted && <div className="nx-alert nx-alert-success">Sent. We will reply to your email.</div>}

        <button type="submit" className="pb-btn pb-btn-accent" style={{ minHeight: 52, fontSize: '1rem' }} disabled={submitting}>
          {submitting ? 'Sending...' : 'Send inquiry'}
        </button>
      </form>
    </div>
  );
}
