import { supabase } from './supabase';

export const FLAG_REASONS = [
  { value: 'blocked', label: 'Blocked', hint: 'Waiting on something to continue' },
  { value: 'scope_change', label: 'Scope change', hint: 'The client is asking for more than agreed' },
  { value: 'more_time', label: 'Need more time', hint: 'The deadline will slip' },
  { value: 'other', label: 'Something else', hint: 'Anything the admin should know' },
];

export function flagReasonLabel(value) {
  return FLAG_REASONS.find((r) => r.value === value)?.label || 'Flag';
}

/** Flags for one project, or every open flag when no project is given. */
export async function fetchFlags({ projectId, openOnly = false } = {}) {
  let query = supabase
    .from('project_flags')
    .select('id, project_id, raised_by, reason, details, status, created_at, handled_at')
    .order('created_at', { ascending: false });
  if (projectId) query = query.eq('project_id', projectId);
  if (openOnly) query = query.eq('status', 'open');
  const { data, error } = await query;
  if (error) return [];
  return data || [];
}

export async function raiseFlag({ projectId, userId, reason, details }) {
  const { error } = await supabase.from('project_flags').insert({
    project_id: projectId,
    raised_by: userId,
    reason,
    details: details || null,
  });
  return { error };
}

export async function handleFlag(flagId, adminId) {
  const { error } = await supabase
    .from('project_flags')
    .update({ status: 'handled', handled_by: adminId, handled_at: new Date().toISOString() })
    .eq('id', flagId);
  return { error };
}

/** Flags shown inside Team notes so the history stays in one place. */
export function flagsAsNoteItems(flags) {
  return flags.map((f) => ({
    id: f.id,
    at: f.created_at,
    title: `Flagged to admin: ${flagReasonLabel(f.reason)}${f.status === 'handled' ? ' · handled' : ''}`,
    detail: f.details,
    handled: f.status === 'handled',
  }));
}
