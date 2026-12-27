import test from "node:test";
import assert from "node:assert/strict";
import { computeAttendanceAdjustments, computeNetPay } from "./payroll.mjs";

test("25,000 monthly", () => {
  assert.deepEqual(computeNetPay(25000), {
    sss: 1250,
    philhealth: 625,
    pagibig: 200,
    tax: 313.75,
    net: 22611.25,
    cutoffs: { first: 12500, second: 10111.25 },
  });
});

test("above ceilings caps contributions", () => {
  const r = computeNetPay(200000);
  assert.equal(r.sss, 1750);
  assert.equal(r.philhealth, 2500);
  assert.equal(r.pagibig, 200);
});

test("unchecked deductions are zero", () => {
  const off = { sss: false, philhealth: false, pagibig: false, tax: false };
  assert.deepEqual(computeNetPay(25000, off), {
    sss: 0,
    philhealth: 0,
    pagibig: 0,
    tax: 0,
    net: 25000,
    cutoffs: { first: 12500, second: 12500 },
  });
});

test("regular holiday work adds the DOLE holiday premium", () => {
  const result = computeAttendanceAdjustments({
    monthly: 25000,
    requiredMonthlyHours: 176,
    calendar: { holiday: { type: "holiday" } },
  });

  assert.equal(result.hourlyRate, 142.05);
  assert.equal(result.holidayPremium, 1136.36);
  assert.equal(result.adjustment, 1136.36);
});

test("special non-working holiday work uses the DOLE 130% rate", () => {
  const result = computeAttendanceAdjustments({
    monthly: 25000,
    requiredMonthlyHours: 176,
    calendar: { special: { type: "special" } },
  });

  assert.equal(result.holidayPremium, 340.91);
});

test("government profile does not assume a holiday premium", () => {
  const result = computeAttendanceAdjustments({
    monthly: 25000,
    requiredMonthlyHours: 176,
    profile: "government",
    calendar: { holiday: { type: "holiday" } },
  });

  assert.equal(result.holidayPremium, 0);
  assert.equal(result.adjustment, 0);
});

test("absence and undertime reduce fixed monthly salary", () => {
  const result = computeAttendanceAdjustments({
    monthly: 25000,
    requiredMonthlyHours: 176,
    calendar: {
      absent: { type: "regular", absent: true },
      late: { type: "regular", ut: 2 },
    },
  });

  assert.equal(result.absence, 1136.36);
  assert.equal(result.undertime, 284.09);
  assert.equal(result.adjustment, -1420.45);
});

test("dayHours sets required hours per date (CWW)", () => {
  const result = computeAttendanceAdjustments({
    monthly: 25000,
    requiredMonthlyHours: 160,
    calendar: {
      a: { type: "regular", ut: 2 },
      off: { type: "regular", absent: true },
      rev: { type: "regular", absent: true },
    },
    dayHours: { a: 10, off: 0, rev: 8 },
  });

  assert.equal(result.undertime, 312.5);
  assert.equal(result.absence, 1250);
});

test("each cutoff carries its own attendance; deductions fall on the 30th", () => {
  const r = computeNetPay(25000, undefined, {
    requiredMonthlyHours: 176,
    calendar: {
      "2026-12-10": { type: "regular", absent: true },
      "2026-12-20": { type: "regular", absent: true },
    },
  });

  assert.equal(r.cutoffs.first, 11363.64);
  assert.equal(
    Math.round((r.cutoffs.first + r.cutoffs.second) * 100) / 100,
    r.net,
  );
  assert.ok(r.cutoffs.second < 12500 - 1136.36);
});

test("overtime uses the ordinary-day DOLE rate", () => {
  const result = computeAttendanceAdjustments({
    monthly: 25000,
    requiredMonthlyHours: 176,
    calendar: { overtime: { type: "regular", ot: 2 } },
  });

  assert.equal(result.overtime, 355.11);
});

test("invalid required monthly hours produce no attendance adjustment", () => {
  const result = computeAttendanceAdjustments({
    monthly: 25000,
    requiredMonthlyHours: 0,
    calendar: { holiday: { type: "holiday" } },
  });

  assert.deepEqual(result, {
    hourlyRate: 0,
    holidayPremium: 0,
    overtime: 0,
    undertime: 0,
    absence: 0,
    adjustment: 0,
    adjustmentFirst: 0,
  });
});
