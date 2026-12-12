import { supabase } from './supabase';

/**
 * Support ticket helpers shared by the client and admin pages.
 *
 * The December 2026 SQL update adds support_tickets.project_id, the
 * ticket_replies table and set_ticket_status(). Every helper here falls
 * back to the older shape, so the pages keep working before that update
 * has been run.
 */

const FULL_COLUMNS = 'id, client_id, subject, description, status, created_at, project_id';
const BASIC_COLUMNS = 'id, client_id, subject, description, status, created_at';

export async function fetchTickets({ clientId } = {}) {
  const run = (columns) => {
    let query = supabase.from('support_tickets').select(columns).order('created_at', { ascending: false });
    if (clientId) query = query.eq('client_id', clientId);
    return query;
  };

  let { data, error } = await run(FULL_COLUMNS);
  if (error) ({ data } = await run(BASIC_COLUMNS));
  return data || [];
}

export async function createTicket({ clientId, subject, description, projectId }) {
  const base = { client_id: clientId, subject, description, status: 'open' };

  if (projectId) {
    const { data, error } = await supabase
      .from('support_tickets')
      .insert({ ...base, project_id: projectId })
      .select('id')
      .single();
    if (!error) return { id: data?.id, error: null };
  }

  const { data, error } = await supabase.from('support_tickets').insert(base).select('id').single();
  return { id: data?.id, error };
}

/**
 * Latest reply per ticket, used for "Nexora replied" and sorting.
 * Returns a map of ticket_id -> { author_id, created_at }.
 */
export async function fetchLatestReplies(ticketIds) {
  if (!ticketIds.length) return {};
  const { data, error } = await supabase
    .from('ticket_replies')
    .select('ticket_id, author_id, created_at')
    .in('ticket_id', ticketIds)
    .order('created_at', { ascending: true });
  if (error || !data) return {};
  const map = {};
  data.forEach((r) => {
    map[r.ticket_id] = r;
  });
  return map;
}

export async function setTicketStatus(ticketId, status) {
  const { error } = await supabase.rpc('set_ticket_status', { p_ticket: ticketId, p_status: status });
  if (!error) return { error: null };

  // Before the SQL update the function does not exist yet; admins can still
  // update the row directly with their existing rights.
  const fallback = await supabase.from('support_tickets').update({ status }).eq('id', ticketId);
  return { error: fallback.error };
}

export function ticketRef(id = '') {
  return `#${id.slice(0, 6).toUpperCase()}`;
}
