/** A backup opened from another app (an email attachment, the Files app) goes to the Backup page, which asks first. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return /^(content|file):\/\//i.test(path) ? `/manage/backup?open=${encodeURIComponent(path)}` : path;
}
