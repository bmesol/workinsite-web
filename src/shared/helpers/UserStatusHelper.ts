/**
 * Only active users can be assigned (site supervisors, task assignees).
 *
 * A user counts as inactive only when the API says `isActive: false`; a missing
 * flag (e.g. a record seeded from offline storage) is treated as active so it is
 * never hidden by mistake.
 */
export const isActiveUser = (
  user?: { isActive?: boolean | null } | null,
): boolean => !!user && user.isActive !== false;

/**
 * Returns the active users from `users`.
 *
 * `keepId` keeps one existing assignment visible even when that user has since
 * been deactivated (e.g. the current assignee of a task being edited), so the form
 * still shows who it is assigned to — it just can't be picked for a new assignment.
 */
export const activeUsersOnly = <T extends { id: number | string; isActive?: boolean | null }>(
  users?: T[] | null,
  keepId?: number | string | null,
): T[] =>
  (users ?? []).filter(
    u =>
      isActiveUser(u) ||
      (keepId !== undefined && keepId !== null && keepId !== '' && String(u.id) === String(keepId)),
  );
