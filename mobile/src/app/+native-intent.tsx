// A backup file opened from outside the app (tapping the attachment in Gmail, or a file in the Files app)
// arrives as a content:// or file:// link. Send it to the Backup screen, which asks before restoring it.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (/^(content|file):\/\//i.test(path)) return `/admin/backup?import=${encodeURIComponent(path)}`;
  } catch {}
  return path;
}
