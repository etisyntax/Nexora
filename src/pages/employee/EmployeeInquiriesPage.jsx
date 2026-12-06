import { useEffect, useState } from 'react';
import { Button, Card, DataTable, StatusPill } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';

export function EmployeeInquiriesPage() {
  const [inquiries, setInquiries] = useState([]);
  const [selected, setSelected] = useState(null);

  const loadInquiries = async () => {
    const { data } = await supabase
      .from('public_inquiries')
      .select('id, full_name, email, phone, inquiry_type, message, status')
      .order('created_at', { ascending: false });
    setInquiries(data || []);
  };

  useEffect(() => {
    void loadInquiries();
  }, []);

  const markReviewed = async (id) => {
    await supabase.from('public_inquiries').update({ status: 'reviewed' }).eq('id', id);
    await loadInquiries();
  };

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Public inquiries</h1>

      <DataTable
        columns={[
          { key: 'name', label: 'Name', render: (r) => r.full_name },
          { key: 'type', label: 'Type', render: (r) => r.inquiry_type },
          { key: 'message', label: 'Message', render: (r) => r.message },
          { key: 'status', label: 'Status', render: (r) => <StatusPill status={r.status} /> },
          {
            key: 'action',
            label: '',
            render: (r) =>
              r.status === 'new' ? (
                <Button size="sm" variant="primary" onClick={() => markReviewed(r.id)}>
                  Mark reviewed
                </Button>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => setSelected(r)}>
                  View
                </Button>
              ),
          },
        ]}
        rows={inquiries}
        emptyTitle="No inquiries yet"
      />

      {selected && (
        <Card className="nx-stack-sm" style={{ maxWidth: 600 }}>
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              {selected.full_name}
            </h2>
            <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
          <div className="nx-small">
            {selected.email} {selected.phone ? `• ${selected.phone}` : ''}
          </div>
          <p style={{ margin: 0 }}>{selected.message}</p>
        </Card>
      )}
    </div>
  );
}