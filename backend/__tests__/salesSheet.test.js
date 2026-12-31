'use strict';
const { salesCsv, salesDays, COLUMNS } = require('../lib/salesSheet');

const at = (day, h = 8) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const order = (id, day, extra = {}) => ({
  id: '#' + id, type: 'Takeaway', createdAt: at(day), total: 100, posStatus: 'closed', paid: true, payment: 'Paid',
  paymentMethod: 'Cash', amountPaid: 100, items: [{ name: 'Fried Rice', quantity: 1 }], ...extra,
});

describe('sales sheet', () => {
  test('one row per day, newest first, with totals by type and payment', () => {
    const csv = salesCsv({
      orders: [
        order(1, '2026-12-30', { type: 'Dine-in', total: 250, amountPaid: 250, paymentMethod: 'UPI' }),
        order(2, '2026-12-30'),
        order(3, '2026-12-30', { type: 'Delivery', total: 300, paid: false, payment: 'Pending', amountPaid: 0 }),
        order(4, '2026-12-30', { posStatus: 'cancelled', status: 'Cancelled' }),
        order(5, '2026-12-31'),
      ],
    });
    const rows = csv.trim().split('\r\n').map((r) => r.split(','));
    expect(rows[0]).toEqual(COLUMNS);
    expect(rows[1][0]).toBe('2026-12-31');
    expect(rows[2]).toEqual(['2026-12-30', '3', '250', '100', '300', '650', '350', '300', '100', '250', '0', '1']);
  });

  test('archived day totals are added to the bills still stored for that day', () => {
    const days = salesDays({
      dailySummaries: {
        '2026-11-01': { archiveVersion: 2, total: { orders: 2, amount: 200 }, takeaway: { orders: 2, amount: 200 }, paid: { orders: 2, amount: 200 }, payments: { Cash: 200 } },
        '2026-10-01': { total: { orders: 9, amount: 900 }, payments: {} },
      },
      orders: [order(1, '2026-11-01', { paid: false, payment: 'Pending', amountPaid: 0 }), order(2, '2026-10-01')],
    });
    expect(days.map((d) => d.date)).toEqual(['2026-11-01', '2026-10-01']);
    expect(days[0].total).toEqual({ orders: 3, amount: 300 });
    expect(days[0].notPaid).toEqual({ orders: 1, amount: 100 });
    // Older day totals already counted the bills that were open then.
    expect(days[1].total).toEqual({ orders: 9, amount: 900 });
  });

  test('an empty restaurant still gets the heading row', () => {
    expect(salesCsv({}).trim()).toBe(COLUMNS.join(','));
  });
});
