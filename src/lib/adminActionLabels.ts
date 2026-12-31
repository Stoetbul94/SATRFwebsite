/** Plain words for every action the admin panel records. Newer names first in each group. */
export const ADMIN_ACTION_LABELS: Record<string, string> = {
  set_status_active: 'Approved or reactivated a member',
  set_status_rejected: 'Rejected a member',
  set_status_suspended: 'Suspended a member',
  set_status_pending: 'Set a member back to pending',
  change_user_role: 'Changed a role',
  change_user_athlete_flag: 'Changed athlete dashboard access',
  link_member_history: 'Linked older scores to a member',
  create_event: 'Created an event',
  update_event: 'Changed an event',
  delete_event: 'Deleted an event',
  update_registration: 'Changed an entry',
  create_score: 'Added scores',
  import_scores: 'Imported scores',
  update_score: 'Changed a score',
  delete_score: 'Deleted a score',
  publish_notification: 'Sent a notification',
  create_call_for_entries_draft: 'Made a Call for Entries draft',
  publish_event_document: 'Published a document',
  archive_event_document: 'Archived a document',
  delete_event_document_draft: 'Deleted a document draft',
  activate_user: 'Activated a login',
  deactivate_user: 'Deactivated a login',
  self_promote_admin: 'Became the first admin',
};

export function adminActionLabel(action: string): string {
  return ADMIN_ACTION_LABELS[action] ?? action.replace(/_/g, ' ');
}

export function adminActionColor(action: string): string {
  if (/delete|reject|suspend|deactivate/.test(action)) return 'red';
  if (/archive/.test(action)) return 'orange';
  if (/role|admin/.test(action)) return 'purple';
  if (/create|import|active|activate|publish/.test(action)) return 'green';
  return 'blue';
}
