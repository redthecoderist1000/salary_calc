// UNVERIFIED draft rates (2025 values); confirm against SSS, PhilHealth, Pag-IBIG and BIR before relying on them.
const RATES = {
  sss: { employee: 0.05, min: 5000, max: 35000, step: 500 },
  philhealth: { employee: 0.025, min: 10000, max: 100000 },
  pagibig: { employee: 0.02, maxBase: 10000 },
  // [annual income above, base tax, marginal rate] per TRAIN (2023 onward)
  tax: [
    [8_000_000, 2_202_500, 0.35],
    [2_000_000, 402_500, 0.3],
    [800_000, 102_500, 0.25],
    [400_000, 22_500, 0.2],
    [250_000, 0, 0.15],
    [0, 0, 0],
  ],
};

export const PAYROLL_PROFILES = {
  private: {
    label: "Private sector (DOLE)",
    regularHoliday: 2,
    specialNonWorkingHoliday: 1.3,
    restDay: 1.3,
    regularOvertime: 1.25,
    holidayOvertime: 2.3,
    specialOvertime: 1.69,
    unpaidSpecialHoliday: true,
  },
  government: {
    label: "Government (CSC/DBM)",
    regularHoliday: 1,
    specialNonWorkingHoliday: 1,
    restDay: 1,
    regularOvertime: 1,
    holidayOvertime: 1,
    specialOvertime: 1,
    unpaidSpecialHoliday: false,
  },
};

const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
const round2 = (n) => Math.round(n * 100) / 100;

const finite = (value, fallback = 0) =>
  Number.isFinite(Number(value)) ? Number(value) : fallback;

export function computeAttendanceAdjustments({
  monthly,
  requiredMonthlyHours,
  calendar = {},
  profile = "private",
  defaultDailyHours = 8,
  dayHours = {},
}) {
  const rules = PAYROLL_PROFILES[profile] ?? PAYROLL_PROFILES.private;
  const monthlyHours = finite(requiredMonthlyHours);
  if (monthlyHours <= 0 || monthly <= 0) {
    return {
      hourlyRate: 0,
      holidayPremium: 0,
      overtime: 0,
      undertime: 0,
      absence: 0,
      adjustment: 0,
      adjustmentFirst: 0,
    };
  }

  const hourlyRate = monthly / monthlyHours;
  let holidayPremium = 0;
  let overtime = 0;
  let undertime = 0;
  let absence = 0;
  let adjustmentFirst = 0;
  const net = () => holidayPremium + overtime - undertime - absence;

  for (const [key, entry] of Object.entries(calendar)) {
    const was = net();
    const type = entry.type ?? "regular";
    const requiredHours = Math.max(
      0,
      finite(dayHours[key], finite(entry.hours, finite(defaultDailyHours))),
    );
    const ot = Math.max(0, finite(entry.ot));
    const ut = Math.min(requiredHours, Math.max(0, finite(entry.ut)));

    if (entry.absent) {
      if (
        type === "regular" ||
        (type === "special" && rules.unpaidSpecialHoliday)
      ) {
        absence += hourlyRate * requiredHours;
      }
    } else {
      undertime += hourlyRate * ut;
      const workedHours = Math.min(
        requiredHours,
        Math.max(0, requiredHours - ut),
      );
      const multiplier =
        type === "holiday"
          ? rules.regularHoliday
          : type === "special"
            ? rules.specialNonWorkingHoliday
            : type === "weekend"
              ? rules.restDay
              : 1;
      holidayPremium += hourlyRate * workedHours * Math.max(0, multiplier - 1);

      if (ot > 0) {
        const overtimeMultiplier =
          type === "holiday"
            ? rules.holidayOvertime
            : type === "special"
              ? rules.specialOvertime
              : type === "weekend"
                ? rules.specialOvertime
                : rules.regularOvertime;
        overtime += hourlyRate * ot * Math.max(0, overtimeMultiplier);
      }
    }

    // Keys are YYYY-MM-DD; days 1-15 belong to the first cutoff.
    if (Number(key.slice(8, 10)) <= 15) adjustmentFirst += net() - was;
  }

  return {
    hourlyRate: round2(hourlyRate),
    holidayPremium: round2(holidayPremium),
    overtime: round2(overtime),
    undertime: round2(undertime),
    absence: round2(absence),
    adjustment: round2(holidayPremium + overtime - undertime - absence),
    adjustmentFirst: round2(adjustmentFirst),
  };
}

export function computeNetPay(monthly, include = {}, attendance = {}) {
  const on = {
    sss: true,
    philhealth: true,
    pagibig: true,
    tax: true,
    ...include,
  };
  const { sss: s, philhealth: p, pagibig: g } = RATES;
  const hasAttendance = Object.keys(attendance).length > 0;
  const adjustments = computeAttendanceAdjustments({ monthly, ...attendance });
  const adjustedGross = Math.max(monthly + adjustments.adjustment, 0);
  const msc = clamp(Math.round(monthly / s.step) * s.step, s.min, s.max);
  const sss = on.sss ? round2(msc * s.employee) : 0;
  const philhealth = on.philhealth
    ? round2(clamp(monthly, p.min, p.max) * p.employee)
    : 0;
  const pagibig = on.pagibig
    ? round2(Math.min(monthly, g.maxBase) * g.employee)
    : 0;

  const taxable = Math.max(adjustedGross - sss - philhealth - pagibig, 0);
  const annual = taxable * 12;
  const [floor, base, rate] =
    RATES.tax.find(([f]) => annual > f) ?? RATES.tax.at(-1);
  const tax = on.tax ? round2((base + (annual - floor) * rate) / 12) : 0;

  const netPay = round2(adjustedGross - sss - philhealth - pagibig - tax);
  // Contributions and tax are all taken on the second (30th) cutoff.
  const first = round2(monthly / 2 + adjustments.adjustmentFirst);

  return {
    sss,
    philhealth,
    pagibig,
    tax,
    ...(hasAttendance ? adjustments : {}),
    net: netPay,
    cutoffs: { first, second: round2(netPay - first) },
  };
}
