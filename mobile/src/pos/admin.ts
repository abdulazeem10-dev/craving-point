// Mirrors getAdminNavList() in frontend/app-v2.js: which admin pages the signed-in user sees in the ☰ menu.
export type AdminPage = { id: 'reports' | 'customers' | 'cashflow' | 'menu' | 'staff' | 'payments' | 'settings' | 'printer' | 'backup'; icon: string; label: string; route: string };

const featureEnabled = (profile: any, k: string) => !profile?.features || profile.features[k] !== false;

export function adminPages(profile: any): AdminPage[] {
  const role = profile?.role;
  const isStaff = role === 'restaurant_staff';
  const perms: string[] = profile?.permissions || [];
  const can = (k: string) => !isStaff || perms.includes(k);

  const all: { id: AdminPage['id']; icon: string; label: string; feature?: string; cashflow?: boolean; perm?: string }[] = [
    { id: 'reports', icon: '▥', label: 'Reports', feature: 'reports', perm: 'reports' },
    { id: 'customers', icon: '♙', label: 'Customers', feature: 'customerDetails', perm: 'customerDetails' },
    { id: 'cashflow', icon: '↔', label: 'Cash flow', cashflow: true },
    { id: 'menu', icon: '◈', label: 'Menu', feature: 'menu', perm: 'menu' },
    { id: 'staff', icon: '♙', label: 'Staff', cashflow: true },
    { id: 'payments', icon: '₹', label: 'Payments', feature: 'payments', perm: 'payments' },
  ];

  const out: AdminPage[] = all
    .filter((x) => !x.feature || featureEnabled(profile, x.feature))
    .filter((x) => !x.cashflow || (!isStaff && profile?.features?.staff !== false))
    .filter((x) => !x.perm || can(x.perm))
    .filter((x) => x.id !== 'customers' || !isStaff || perms.includes('orders') || perms.includes('billing'))
    .map((x) => ({ id: x.id, icon: x.icon, label: x.label, route: `/admin/${x.id}` }));

  if (!isStaff) out.push({ id: 'settings', icon: '⚙', label: 'Settings', route: '/admin/settings' });
  // App only: the Bluetooth bill printer is set up per phone, so everyone (staff too) can reach it.
  out.push({ id: 'printer', icon: '🖨', label: 'Printer', route: '/printer-settings' });
  // App only (not on the website): data lives on the phone, so everyone who uses it can back it up.
  out.push({ id: 'backup', icon: '⤓', label: 'Backup', route: '/admin/backup' });
  return out;
}
