import assert from 'node:assert/strict';
import { weekRange, monthRange, iso, addDays, fmtDuration } from '../src/lib/dates.js';
import { toCsv, reportToRows } from '../src/lib/csv.js';
import { assignableRoles, canEditUser, canManageStaff, canUseDesktop } from '../src/lib/roles.js';

// Hafta: Pazartesi–Pazar
let w = weekRange(new Date(2026, 11, 21)); // 21 Aralık 2026 = Pazartesi
assert.deepEqual([w.from, w.to], ['2026-12-21', '2026-12-27']);
w = weekRange(new Date(2026, 11, 27)); // Pazar
assert.deepEqual([w.from, w.to], ['2026-12-21', '2026-12-27']);
w = weekRange(new Date(2027, 0, 1)); // Cuma, yıl geçişi
assert.deepEqual([w.from, w.to], ['2026-12-28', '2027-01-03']);
// Ay
assert.deepEqual([monthRange(2026, 1).from, monthRange(2026, 1).to], ['2026-02-01', '2026-02-28']);
assert.equal(monthRange(2028, 1).to, '2028-02-29');
assert.equal(monthRange(2026, 11).to, '2026-12-31');
assert.equal(iso(addDays(new Date(2026, 11, 28), 7)), '2027-01-04');
assert.equal(fmtDuration(95), '1 sa 35 dk');

// CSV
const csv = toCsv([['a;b', 'x"y', '=1+1', 5], ['ç', null, 'ok']]);
assert.ok(csv.startsWith('﻿'));
assert.equal(csv.split('\r\n')[0].slice(1), '"a;b";"x""y";\'=1+1;5');
assert.equal(csv.split('\r\n')[1], 'ç;;ok');
const rep = { from: '2026-12-21', to: '2026-12-27', totals: { ops_started: 1, ops_completed: 1, overtime_hours: 4.5, overtime_count: 1, leave_count: 0, status_count: 1 },
  by_worker: [{ full_name: 'Veli', ops_started: 1, ops_completed: 1, overtime_hours: 4.5, leave_count: 0, status_count: 1 }],
  by_machine: [{ name: 'CNC-1', area: null, ops_started: 1, ops_completed: 1 }], by_day: [{ date: '2026-12-21', started: 1, completed: 1 }],
  status_by_reason: [{ reason: 'machine_fault', count: 1 }] };
assert.ok(reportToRows(rep, 'T').some((r) => r[0] === 'Makina Arızası'));

// Roller
const ALL = ['founder', 'developer', 'tech_office', 'manager', 'worker'];
for (const top of ['founder', 'developer', 'tech_office']) {
  assert.deepEqual(assignableRoles(top), ALL);
  assert.ok(canManageStaff(top) && canUseDesktop(top));
  assert.ok(canEditUser({ id: 1, role: top }, { id: 2, role: 'founder' }));
}
assert.deepEqual(assignableRoles('manager'), ['worker']);
assert.deepEqual(assignableRoles('worker'), []);
assert.ok(!canUseDesktop('worker'));
assert.ok(!canEditUser({ id: 1, role: 'manager' }, { id: 2, role: 'tech_office' }));
assert.ok(canEditUser({ id: 1, role: 'founder' }, { id: 1, role: 'founder' }));
assert.ok(canEditUser({ id: 1, role: 'manager' }, { id: 1, role: 'manager' }));
console.log('lib testleri geçti');
