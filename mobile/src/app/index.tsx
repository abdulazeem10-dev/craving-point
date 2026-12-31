import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { choiceDialog } from '../pos/AppDialog';
import { useRouter, Redirect } from 'expo-router';
import { Fonts } from '../theme';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { usePos, clearPosCache, flushPendingSave, SERVER_SYNC } from '../pos/store';
import { autoFolderBackup, getLastBackup, isDailyBackupDue, shareBackup } from '../pos/backup';
import { usePosTheme } from '../pos/theme';
import { RESTAURANT } from '../pos/data';
import { adminPages } from '../pos/admin';
import { activeOrdersOfType, busyTablesCount, closedTodayOrders, money, notPaidOrders, orderStatusOf, orderItemCount, waitingOrders } from '../pos/helpers';
import { Screen } from '../pos/ui';
import { confirmDialog } from '../pos/orderActions';
import { PosIcon } from '../pos/icons';
import { useShallow } from 'zustand/react/shallow';
import { isPlatformToken } from '../services/api';

function todayLabel() {
  const d = new Date();
  return `${d.toLocaleDateString('en-US', { weekday: 'long' })}, ${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'short' })}`;
}

export default function HomeScreen() {
  const router = useRouter();
  const { token, logout } = useAuthStore();
  const platform = isPlatformToken(token);
  const toggle = useThemeStore((s) => s.toggle);
  const { data, profile, loaded, loading, load, cart, cartType, rev, syncBlocked } = usePos(useShallow((st) => ({ data: st.data, profile: st.profile, loaded: st.loaded, loading: st.loading, load: st.load, cart: st.cart, cartType: st.cartType, rev: st.rev, syncBlocked: st.syncBlocked })));
  const C = usePosTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [backupDue, setBackupDue] = useState(false);
  const checkBackup = () => { getLastBackup().then((d) => setBackupDue(isDailyBackupDue(d))); };
  useEffect(() => {
    if (!token || platform) return;
    checkBackup();
    const t = setInterval(checkBackup, 10 * 60 * 1000); // a new day can start while the app is open
    return () => clearInterval(t);
  }, [token, platform]);
  // Last days of a trial or paid plan: one reminder a day, so the lock never comes as a surprise.
  const sub: any = profile?.subscription;
  useEffect(() => {
    if (!sub || sub.locked || !['trial', 'paid'].includes(sub.plan) || !(sub.daysLeft <= (sub.plan === 'trial' ? 2 : 5))) return;
    const key = 'al-farooq-plan-reminder';
    const today = new Date().toDateString();
    AsyncStorage.getItem(key).then(async (seen) => {
      if (seen === today) return;
      await AsyncStorage.setItem(key, today);
      const contact = String(sub.contact || '').trim();
      const phone = (contact.match(/\+?\d[\d\s-]{8,}\d/) || [''])[0].replace(/[\s-]/g, '');
      const when = sub.daysLeft <= 1 ? 'today' : `in ${sub.daysLeft} days`;
      const choice = await choiceDialog({
        title: sub.plan === 'trial' ? `⏰ Your free trial ends ${when}` : `⏰ Your subscription ends ${when}`,
        body: `After that the app and website stop working until ${sub.plan === 'trial' ? 'you buy a subscription' : 'it is renewed'}. Your data stays safe.${contact ? `\n\nContact: ${contact}` : ''}`,
        confirmLabel: phone ? 'Call now' : 'OK',
        cancelLabel: phone ? 'Later' : 'Close',
      });
      if (choice === 'confirm' && phone) Linking.openURL('tel:' + phone).catch(() => {});
    }).catch(() => {});
  }, [sub?.plan, sub?.daysLeft, sub?.locked]); // eslint-disable-line react-hooks/exhaustive-deps
  const backupNow = async () => {
    try { await shareBackup(); } catch (e: any) { usePos.getState().showToast(e?.message || 'Backup failed'); }
    checkBackup();
  };

  useEffect(() => {
    if (token && !platform) load();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  // once the data is loaded, keep today's copy in the phone backup folder (if the owner chose one)
  useEffect(() => {
    if (token && !platform && loaded) autoFolderBackup();
  }, [token, platform, loaded]);

  if (!token) return <Redirect href="/login" />;
  if (platform) return <Redirect href="/platform" />;

  const name = profile?.name || 'Al-farooq';
  const counts = {
    busy: busyTablesCount(data),
    takeaway: activeOrdersOfType(data, 'takeaway').length,
    delivery: activeOrdersOfType(data, 'delivery').length,
    closed: closedTodayOrders(data).filter((o) => orderStatusOf(o) === 'closed').length,
  };
  const cartQty = orderItemCount(cart);
  const waitingCount = waitingOrders(data).length;
  const notPaid = notPaidOrders(data);
  const notPaidDue = notPaid.reduce((s, o) => s + Number(o.total || 0), 0);

  const go = (path: any) => {
    setMenuOpen(false);
    router.push(path);
  };
  const finishSignOut = async (keepPhoneData: boolean) => {
    try { await usePos.getState().req('/auth/logout', { method: 'POST' }); } catch {}
    // Phone-only mode: the data on this phone is the only copy, so signing out never deletes it.
    // Sync mode: unsynced changes stay on the phone and are sent the next time this restaurant signs in.
    if (SERVER_SYNC && !keepPhoneData) await clearPosCache();
    else await flushPendingSave(); // the last change is written to this restaurant's file before signing out
    logout();
    usePos.getState().reset();
    router.replace('/login');
  };
  const signOut = async () => {
    setMenuOpen(false);
    const pos = usePos.getState();
    if (pos.pendingSync && !pos.syncBlocked) await pos.persist();
    if (!usePos.getState().pendingSync) return finishSignOut(false);
    const ok = await confirmDialog({
      title: 'Changes not synced yet',
      body: 'Some changes have not reached the server. They stay saved on this phone and sync when this restaurant signs in again on this phone.',
      confirmLabel: 'Sign out',
      cancelLabel: 'Cancel',
    });
    if (ok) finishSignOut(true);
  };
  const discard = async () => {
    const ok = await confirmDialog({
      title: 'Discard changes on this phone?',
      body: 'The server refused them. The latest data from the server will replace what is on this phone.',
      confirmLabel: 'Discard',
      cancelLabel: 'Cancel',
    });
    if (ok) usePos.getState().discardLocalChanges();
  };

  const rows = [
    { key: 'dinein', icon: 'dinein', title: 'Dine In', sub: counts.busy === 1 ? 'table busy' : 'tables busy', count: counts.busy },
    { key: 'takeaway', icon: 'takeaway', title: 'Takeaway', sub: counts.takeaway === 1 ? 'order waiting' : 'orders waiting', count: counts.takeaway },
    { key: 'delivery', icon: 'delivery', title: 'Delivery', sub: counts.delivery === 1 ? 'order to deliver' : 'orders to deliver', count: counts.delivery },
  ];

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.brandWrap}>
          <View style={[styles.logo, { backgroundColor: C.red }]}>
            <Text style={styles.logoText}>{name.split(/\s+/).slice(0, 2).map((w: string) => w[0]?.toUpperCase()).join('')}</Text>
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={[styles.brandName, { color: C.ink }]} numberOfLines={1}>{name}</Text>
            <Text style={[styles.brandSub, { color: C.muted }]} numberOfLines={1}>{RESTAURANT.tagline} · {todayLabel()}</Text>
          </View>
        </View>
        <View style={styles.headerBtns}>
          <TouchableOpacity onPress={toggle} style={styles.iconBtn} accessibilityLabel="Toggle theme">
            <Text style={{ fontSize: 18, color: C.ink }}>{C.isDark ? '☾' : '☀'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setMenuOpen((o) => !o)} style={styles.iconBtn} accessibilityLabel="Menu">
            <PosIcon name="menu" color={C.ink} size={22} />
          </TouchableOpacity>
        </View>
      </View>

      {menuOpen && (
        <View style={[styles.menu, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[styles.menuTitle, { color: C.muted }]}>MENU</Text>
          {adminPages(profile).map((p) => (
            <TouchableOpacity key={p.id} style={styles.menuItem} onPress={() => go(p.route)}>
              <Text style={[styles.menuItemText, { color: C.ink }]}>{p.icon}  {p.label}</Text>
            </TouchableOpacity>
          ))}
          <View style={[styles.menuSep, { backgroundColor: C.border }]} />
          <TouchableOpacity style={styles.menuItem} onPress={signOut}>
            <Text style={[styles.menuItemText, { color: C.red }]}>↪  Sign out</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && !loaded ? (
        <View style={styles.loading}><ActivityIndicator color={C.red} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={styles.stack}>
          {backupDue && (
            <View style={[styles.modeCard, { backgroundColor: C.redSoft, borderColor: C.red, flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 14, color: C.red }}>Daily backup</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: 13, color: C.ink }}>Keep an extra copy of today’s data: back it up to your Gmail.</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity activeOpacity={0.9} onPress={backupNow} style={{ backgroundColor: C.red, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 13, color: '#fff' }}>Back up now</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.9} onPress={() => go('/admin/backup')} style={{ borderColor: C.red, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 }}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 13, color: C.red }}>Options</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          {(profile as any)?.backupHealth && !(profile as any).backupHealth.ok && (
            <TouchableOpacity activeOpacity={0.9} onPress={() => go('/admin/backup')} style={{ backgroundColor: '#fee2e2', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: '#b91c1c' }}>⚠ {(profile as any).backupHealth.message}</Text>
            </TouchableOpacity>
          )}
          {sub && !sub.locked && (sub.plan === 'trial' || (sub.plan === 'paid' && sub.daysLeft <= 5)) && (
            <View style={{ backgroundColor: sub.daysLeft <= 1 ? '#fee2e2' : '#fef3c7', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13, color: sub.daysLeft <= 1 ? '#b91c1c' : '#92400e' }}>
                {sub.plan === 'trial' ? 'Free trial' : 'Subscription'} · {sub.daysLeft} {sub.daysLeft === 1 ? 'day' : 'days'} left.{' '}
                {sub.plan === 'trial' ? 'Contact us to buy a subscription.' : 'Contact us to renew.'}
              </Text>
            </View>
          )}
          {syncBlocked && (
            <View style={[styles.modeCard, { backgroundColor: C.redSoft, borderColor: C.red, flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: 13.5, color: C.red }}>{syncBlocked.message}</Text>
              <TouchableOpacity activeOpacity={0.9} onPress={syncBlocked.kind === 'auth' ? signOut : discard}
                style={{ alignSelf: 'flex-start', backgroundColor: C.red, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 }}>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 13, color: '#fff' }}>{syncBlocked.kind === 'auth' ? 'Sign in again' : 'Discard phone changes'}</Text>
              </TouchableOpacity>
            </View>
          )}
          {rows.map((r) => (
            <TouchableOpacity key={r.key} activeOpacity={0.9}
              style={[styles.modeCard, { backgroundColor: C.card, borderColor: C.border }]}
              onPress={() => go({ pathname: '/orders', params: { tab: r.key } })}>
              <View style={[styles.modeIcon, { backgroundColor: C.redSoft }]}><PosIcon name={r.icon} color={C.red} size={21} /></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modeTitle, { color: C.ink }]}>{r.title}</Text>
                <Text style={[styles.modeSub, { color: C.muted }]}>{r.sub}</Text>
              </View>
              <Text style={[styles.modeCount, { color: r.count ? C.ink : C.zero }]}>{r.count}</Text>
              <Text style={[styles.chevron, { color: C.muted }]}>›</Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity activeOpacity={0.9} onPress={() => go('/new')}
            style={[styles.newOrder, { backgroundColor: C.red, shadowColor: C.red }]}>
            <View style={styles.plus}><Text style={[styles.plusText, { color: C.red }]}>+</Text></View>
            <Text style={styles.newOrderTitle}>NEW ORDER</Text>
            <Text style={styles.newOrderSub}>Dine In, Takeaway or Delivery</Text>
          </TouchableOpacity>

          {cartQty > 0 && (
            <TouchableOpacity activeOpacity={0.9} onPress={() => go('/cart')}
              style={[styles.modeCard, { backgroundColor: C.redSoft, borderColor: C.red }]}>
              <Text style={[styles.modeTitle, { color: C.red, flex: 1 }]}>
                Continue {cartType === 'delivery' ? 'Delivery' : 'Takeaway'} ({cartQty} {cartQty === 1 ? 'item' : 'items'})
              </Text>
              <Text style={[styles.chevron, { color: C.red }]}>›</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity activeOpacity={0.9} onPress={() => go('/waiting')}
            style={[styles.modeCard, { backgroundColor: C.card, borderColor: C.border }]}>
            <View style={[styles.modeIcon, { backgroundColor: C.redSoft }]}><PosIcon name="waiting" color={C.red} size={21} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modeTitle, { color: C.ink }]}>Waiting list</Text>
              <Text style={[styles.modeSub, { color: C.muted }]}>parcel not given yet</Text>
            </View>
            <Text style={[styles.modeCount, { color: waitingCount ? C.ink : C.zero }]}>{waitingCount}</Text>
            <Text style={[styles.chevron, { color: C.muted }]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.9} onPress={() => go('/unpaid')}
            style={[styles.modeCard, notPaid.length ? { backgroundColor: C.redSoft, borderColor: C.red } : { backgroundColor: C.card, borderColor: C.border }]}>
            <View style={[styles.modeIcon, { backgroundColor: notPaid.length ? C.red : C.redSoft }]}>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 20, color: notPaid.length ? '#fff' : C.red }}>₹</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modeTitle, { color: notPaid.length ? C.red : C.ink }]}>Not paid</Text>
              <Text style={[styles.modeSub, { color: C.muted }]}>{notPaid.length ? `${money(notPaidDue)} to collect` : 'all orders paid'}</Text>
            </View>
            <Text style={[styles.modeCount, { color: notPaid.length ? C.red : C.zero }]}>{notPaid.length}</Text>
            <Text style={[styles.chevron, { color: notPaid.length ? C.red : C.muted }]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.9} onPress={() => go('/closed')}
            style={[styles.modeCard, { backgroundColor: C.card, borderColor: C.border }]}>
            <View style={[styles.modeIcon, { backgroundColor: C.redSoft }]}><PosIcon name="closed" color={C.red} size={21} /></View>
            <View style={{ flex: 1 }}><Text style={[styles.modeTitle, { color: C.ink }]}>Closed orders</Text></View>
            <Text style={[styles.modeCount, { color: counts.closed ? C.ink : C.zero }]}>{counts.closed}</Text>
            <Text style={[styles.chevron, { color: C.muted }]}>›</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 },
  brandWrap: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  logo: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontFamily: Fonts.bold, fontSize: 18, color: '#fff' },
  brandName: { fontFamily: Fonts.bold, fontSize: 20 },
  brandSub: { fontFamily: Fonts.regular, fontSize: 11.5, marginTop: 1 },
  headerBtns: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  menu: { position: 'absolute', top: 70, right: 16, zIndex: 20, minWidth: 200, borderRadius: 14, borderWidth: 1, paddingVertical: 8, elevation: 8 },
  menuTitle: { fontFamily: Fonts.semiBold, fontSize: 11, letterSpacing: 1, paddingHorizontal: 16, paddingVertical: 6 },
  menuItem: { paddingHorizontal: 16, paddingVertical: 12 },
  menuItemText: { fontFamily: Fonts.medium, fontSize: 14 },
  menuSep: { height: 1, marginVertical: 4 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stack: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  modeCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 999, borderWidth: 1, minHeight: 76, paddingHorizontal: 14, paddingVertical: 12 },
  modeIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  modeTitle: { fontFamily: Fonts.bold, fontSize: 16 },
  modeSub: { fontFamily: Fonts.regular, fontSize: 12.5, marginTop: 1 },
  modeCount: { fontFamily: Fonts.bold, fontSize: 24 },
  chevron: { fontSize: 22, marginLeft: 2 },
  newOrder: { borderRadius: 28, paddingVertical: 28, alignItems: 'center', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 16, elevation: 8 },
  plus: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  plusText: { fontFamily: Fonts.bold, fontSize: 26, lineHeight: 30 },
  newOrderTitle: { fontFamily: Fonts.bold, fontSize: 18, color: '#fff', letterSpacing: 0.5 },
  newOrderSub: { fontFamily: Fonts.regular, fontSize: 12.5, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
});
