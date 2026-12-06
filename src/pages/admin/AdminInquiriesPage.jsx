import { useEffect, useState } from 'react';
import { Button, DataTable, StatusPill } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';

export function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState([]);
  const [tickets, setTickets] = useState([]);

  const loadData = async () => {
    const [inqRes, tktRes] = await Promise.all([
      supabase
        .from('public_inquiries')
        .select('id, full_name, inquiry_type, status')
        .order('created_at', { ascending: false }),
      supabase
        .from('support_tickets')
        .select('id, subject, status')
        .order('created_at', { ascending: false }),
    ]);
    setInquiries(inqRes.data || []);
    setTickets(tktRes.data || []);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const resolveTicket = async (ticketId) => {
    await supabase
      .from('support_tickets')
      .update({ status: 'resolved' })
      .eq('id', ticketId);
    await loadData();
  };

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Inquiries &amp; tickets</h1>

      <DataTable
        columns={[
          { key: 'name', label: 'Name', render: (r) => r.full_name },
          { key: 'type', label: 'Type', render: (r) => r.inquiry_type },
          { key: 'status', label: 'Status', render: (r) => <StatusPill status={r.status} /> },
        ]}
        rows={inquiries}
        emptyTitle="No public inquiries"
      />

      <DataTable
        columns={[
          { key: 'id', label: 'Ticket', render: (t) => `#${t.id.slice(0, 4)}` },
          { key: 'subject', label: 'Subject', render: (t) => t.subject },
          { key: 'status', label: 'Status', render: (t) => <StatusPill status={t.status} /> },
          {
            key: 'action',
            label: '',
            render: (t) =>
              t.status !== 'resolved' ? (
                <Button size="sm" variant="primary" onClick={() => resolveTicket(t.id)}>
                  Reply
                </Button>
              ) : (
                <Button size="sm" variant="secondary">
                  View
                </Button>
              ),
          },
        ]}
        rows={tickets}
        emptyTitle="No support tickets"
      />
    </div>
  );
}