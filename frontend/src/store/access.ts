import { useDocStore } from '../sync/docStore';
import type { Profile } from '../sync/types';

/** What a staff sign-in can be allowed to do. The names are the server's. */
export type Permission = 'billing' | 'orders' | 'payments' | 'menu' | 'inventory' | 'purchases' | 'expenses' | 'reports' | 'customerDetails';

/** Parts of the app the super admin can switch off for a restaurant. */
const featureOn = (p: Profile, name: string) => p.features?.[name] !== false;

export const isOwner = (p: Profile) => p.role === 'restaurant_admin';

/** The owner may do everything; staff only what was ticked for them. */
export const can = (p: Profile, permission: Permission) => isOwner(p) || (p.role === 'restaurant_staff' && (p.permissions ?? []).includes(permission));

/** Each page behind the Home menu button, and whether this sign-in sees it. */
export function pagesFor(p: Profile) {
  const owner = isOwner(p);
  return {
    reports: featureOn(p, 'reports') && can(p, 'reports'),
    cashflow: owner,
    menu: featureOn(p, 'menu') && can(p, 'menu'),
    customers: featureOn(p, 'customerDetails') && (can(p, 'orders') || can(p, 'billing')),
    payments: featureOn(p, 'payments') && can(p, 'payments'),
    staff: owner && featureOn(p, 'staff'),
    settings: owner,
    backup: owner,
  };
}

export const useProfile = () => useDocStore((s) => s.profile);
