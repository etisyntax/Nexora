import { useEffect, useState } from 'react';
import { Button, Card, DataTable } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

const TABS = ['Services', 'Portfolio', 'Testimonials', 'Announcements'];

export function AdminContentPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('Services');

  // Services state
  const [services, setServices] = useState([]);
  const [srvTitle, setSrvTitle] = useState('');
  const [srvSummary, setSrvSummary] = useState('');
  const [srvPrice, setSrvPrice] = useState('');

  // Portfolio state
  const [portfolio, setPortfolio] = useState([]);
  const [portTitle, setPortTitle] = useState('');
  const [portClient, setPortClient] = useState('');
  const [portSummary, setPortSummary] = useState('');
  const [portOutcome, setPortOutcome] = useState('');
  const [portImage, setPortImage] = useState('');

  // Testimonials state
  const [testimonials, setTestimonials] = useState([]);
  const [testClient, setTestClient] = useState('');
  const [testRole, setTestRole] = useState('');
  const [testCompany, setTestCompany] = useState('');
  const [testQuote, setTestQuote] = useState('');

  // Announcements state
  const [announcements, setAnnouncements] = useState([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAllContent = async () => {
    const [srvRes, portRes, testRes, annRes] = await Promise.all([
      supabase
        .from('services')
        .select('id, title, summary, starting_price, is_active')
        .order('title', { ascending: true }),
      supabase
        .from('portfolio_items')
        .select('id, title, client_name, summary, outcome, is_published')
        .order('created_at', { ascending: false }),
      supabase
        .from('testimonials')
        .select('id, client_name, role_title, company, quote, is_published')
        .order('created_at', { ascending: false }),
      supabase
        .from('announcements')
        .select('id, title, body, created_at')
        .order('created_at', { ascending: false }),
    ]);

    setServices(srvRes.data || []);
    setPortfolio(portRes.data || []);
    setTestimonials(testRes.data || []);
    setAnnouncements(annRes.data || []);
  };

  useEffect(() => {
    void loadAllContent();
  }, []);

  const resetAlerts = () => {
    setStatusMsg('');
    setErrorMsg('');
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!srvTitle.trim() || !srvSummary.trim()) return;
    resetAlerts();
    setSubmitting(true);

    const slug = `${srvTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const { error } = await supabase.from('services').insert({
      title: srvTitle.trim(),
      slug,
      summary: srvSummary.trim(),
      description: srvSummary.trim(),
      starting_price: srvPrice !== '' ? Number(srvPrice) : null,
      is_active: true,
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setSrvTitle('');
    setSrvSummary('');
    setSrvPrice('');
    setStatusMsg('Service added.');
    await loadAllContent();
  };

  const handleAddPortfolio = async (e) => {
    e.preventDefault();
    if (!portTitle.trim() || !portClient.trim() || !portSummary.trim()) return;
    resetAlerts();
    setSubmitting(true);

    const { error } = await supabase.from('portfolio_items').insert({
      title: portTitle.trim(),
      client_name: portClient.trim(),
      summary: portSummary.trim(),
      outcome: portOutcome.trim() || null,
      cover_image_url: portImage.trim() || null,
      is_published: true,
      is_demo_record: false,
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setPortTitle('');
    setPortClient('');
    setPortSummary('');
    setPortOutcome('');
    setPortImage('');
    setStatusMsg('Portfolio item published.');
    await loadAllContent();
  };

  const handleAddTestimonial = async (e) => {
    e.preventDefault();
    if (!testClient.trim() || !testQuote.trim()) return;
    resetAlerts();
    setSubmitting(true);

    const { error } = await supabase.from('testimonials').insert({
      client_name: testClient.trim(),
      role_title: testRole.trim() || null,
      company: testCompany.trim() || null,
      quote: testQuote.trim(),
      is_published: true,
      is_demo_record: false,
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setTestClient('');
    setTestRole('');
    setTestCompany('');
    setTestQuote('');
    setStatusMsg('Testimonial published.');
    await loadAllContent();
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!annTitle.trim()) return;
    resetAlerts();
    setSubmitting(true);

    const { error } = await supabase.from('announcements').insert({
      title: annTitle.trim(),
      body: annBody.trim() || null,
      created_by: user?.id || null,
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setAnnTitle('');
    setAnnBody('');
    setStatusMsg('Announcement posted.');
    await loadAllContent();
  };

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Services &amp; portfolio</h1>

      <div className="nx-row" style={{ flexWrap: 'wrap' }}>
        {TABS.map((item) => (
          <Button
            key={item}
            size="sm"
            variant={tab === item ? 'primary' : 'secondary'}
            onClick={() => {
              resetAlerts();
              setTab(item);
            }}
          >
            {item}
          </Button>
        ))}
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {statusMsg && <div className="nx-alert nx-alert-success">{statusMsg}</div>}

      {tab === 'Services' && (
        <div className="nx-grid-2">
          <DataTable
            columns={[
              { key: 'title', label: 'Service', render: (s) => <strong>{s.title}</strong> },
              {
                key: 'price',
                label: 'Starting price',
                render: (s) => (s.starting_price != null ? formatNaira(s.starting_price) : '—'),
              },
              { key: 'active', label: 'Active', render: (s) => (s.is_active ? 'active' : 'inactive') },
            ]}
            rows={services}
            emptyTitle="No services added yet"
          />

          <Card className="nx-stack-md" style={{ alignSelf: 'start' }}>
            <h2 className="nx-card-title">Add service</h2>
            <form onSubmit={handleAddService} className="nx-stack-md">
              <div className="nx-field">
                <label className="nx-label" htmlFor="srv-title">
                  Title
                </label>
                <input
                  id="srv-title"
                  type="text"
                  className="nx-input"
                  value={srvTitle}
                  onChange={(e) => setSrvTitle(e.target.value)}
                  required
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="srv-summary">
                  Summary
                </label>
                <input
                  id="srv-summary"
                  type="text"
                  className="nx-input"
                  value={srvSummary}
                  onChange={(e) => setSrvSummary(e.target.value)}
                  required
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="srv-price">
                  Starting price (NGN)
                </label>
                <input
                  id="srv-price"
                  type="number"
                  min="0"
                  step="0.01"
                  className="nx-input"
                  value={srvPrice}
                  onChange={(e) => setSrvPrice(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Add service'}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'Portfolio' && (
        <div className="nx-grid-2">
          <DataTable
            columns={[
              { key: 'title', label: 'Project', render: (p) => <strong>{p.title}</strong> },
              { key: 'client', label: 'Client', render: (p) => p.client_name },
              { key: 'summary', label: 'Summary', render: (p) => p.summary },
            ]}
            rows={portfolio}
            emptyTitle="No portfolio items yet"
          />

          <Card className="nx-stack-md" style={{ alignSelf: 'start' }}>
            <h2 className="nx-card-title">Add portfolio item</h2>
            <form onSubmit={handleAddPortfolio} className="nx-stack-md">
              <div className="nx-field">
                <label className="nx-label" htmlFor="port-title">
                  Project title
                </label>
                <input
                  id="port-title"
                  type="text"
                  className="nx-input"
                  value={portTitle}
                  onChange={(e) => setPortTitle(e.target.value)}
                  required
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="port-client">
                  Client name
                </label>
                <input
                  id="port-client"
                  type="text"
                  className="nx-input"
                  value={portClient}
                  onChange={(e) => setPortClient(e.target.value)}
                  required
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="port-summary">
                  Summary
                </label>
                <textarea
                  id="port-summary"
                  className="nx-textarea"
                  value={portSummary}
                  onChange={(e) => setPortSummary(e.target.value)}
                  required
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="port-outcome">
                  Outcome (optional)
                </label>
                <input
                  id="port-outcome"
                  type="text"
                  className="nx-input"
                  value={portOutcome}
                  onChange={(e) => setPortOutcome(e.target.value)}
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="port-image">
                  Cover image URL (optional)
                </label>
                <input
                  id="port-image"
                  type="url"
                  className="nx-input"
                  placeholder="https://..."
                  value={portImage}
                  onChange={(e) => setPortImage(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Publishing...' : 'Publish Portfolio Item'}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'Testimonials' && (
        <div className="nx-grid-2">
          <DataTable
            columns={[
              { key: 'client', label: 'Client', render: (t) => <strong>{t.client_name}</strong> },
              { key: 'company', label: 'Company', render: (t) => t.company || '—' },
              { key: 'quote', label: 'Quote', render: (t) => `“${t.quote}”` },
            ]}
            rows={testimonials}
            emptyTitle="No testimonials yet"
          />

          <Card className="nx-stack-md" style={{ alignSelf: 'start' }}>
            <h2 className="nx-card-title">Add testimonial</h2>
            <form onSubmit={handleAddTestimonial} className="nx-stack-md">
              <div className="nx-field">
                <label className="nx-label" htmlFor="test-client">
                  Client name
                </label>
                <input
                  id="test-client"
                  type="text"
                  className="nx-input"
                  value={testClient}
                  onChange={(e) => setTestClient(e.target.value)}
                  required
                />
              </div>
              <div className="nx-grid-2">
                <div className="nx-field">
                  <label className="nx-label" htmlFor="test-role">
                    Role title (optional)
                  </label>
                  <input
                    id="test-role"
                    type="text"
                    className="nx-input"
                    value={testRole}
                    onChange={(e) => setTestRole(e.target.value)}
                  />
                </div>
                <div className="nx-field">
                  <label className="nx-label" htmlFor="test-company">
                    Company (optional)
                  </label>
                  <input
                    id="test-company"
                    type="text"
                    className="nx-input"
                    value={testCompany}
                    onChange={(e) => setTestCompany(e.target.value)}
                  />
                </div>
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="test-quote">
                  Quote
                </label>
                <textarea
                  id="test-quote"
                  className="nx-textarea"
                  value={testQuote}
                  onChange={(e) => setTestQuote(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Publishing...' : 'Add Testimonial'}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === 'Announcements' && (
        <div className="nx-grid-2">
          <DataTable
            columns={[
              { key: 'title', label: 'Announcement', render: (a) => <strong>{a.title}</strong> },
              { key: 'body', label: 'Details', render: (a) => a.body || '—' },
              { key: 'date', label: 'Posted', render: (a) => formatDate(a.created_at) },
            ]}
            rows={announcements}
            emptyTitle="No announcements posted yet"
          />

          <Card className="nx-stack-md" style={{ alignSelf: 'start' }}>
            <h2 className="nx-card-title">Post announcement</h2>
            <form onSubmit={handleAddAnnouncement} className="nx-stack-md">
              <div className="nx-field">
                <label className="nx-label" htmlFor="ann-title">
                  Title
                </label>
                <input
                  id="ann-title"
                  type="text"
                  className="nx-input"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  required
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="ann-body">
                  Message (optional)
                </label>
                <textarea
                  id="ann-body"
                  className="nx-textarea"
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Posting...' : 'Post Announcement'}
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}