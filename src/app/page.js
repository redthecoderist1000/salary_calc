"use client";

import { useState } from "react";
import { computeNetPay, PAYROLL_PROFILES } from "../lib/payroll.mjs";
import WorkCalendar from "./work-calendar";

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const ROWS = [
  ["sss", "SSS"],
  ["philhealth", "PhilHealth"],
  ["pagibig", "Pag-IBIG"],
  ["tax", "Withholding tax"],
];

const percent = (value) => `${Math.round(value * 100)}%`;

export default function Home() {
  const [salary, setSalary] = useState("");
  const [days, setDays] = useState({});
  const [profile, setProfile] = useState("private");
  const [calendarSummary, setCalendarSummary] = useState({
    requiredMonthlyHours: 0,
    defaultDailyHours: 8,
    dayHours: {},
    payDates: [],
  });
  const [result, setResult] = useState(null);
  const [gov, setGov] = useState({
    sss: true,
    philhealth: true,
    pagibig: true,
    tax: true,
  });
  const [custom, setCustom] = useState([]);
  const [draft, setDraft] = useState({ name: "", amount: "" });
  const amount = Number(salary);
  const selectedProfile = PAYROLL_PROFILES[profile] ?? PAYROLL_PROFILES.private;

  const addCustom = () => {
    const name = draft.name.trim();
    const value = Number(draft.amount);
    if (!name || !(value > 0)) return;
    setCustom([...custom, { id: Date.now(), name, amount: value }]);
    setDraft({ name: "", amount: "" });
  };
  const customTotal = result?.custom.reduce((sum, c) => sum + c.amount, 0) ?? 0;

  const submit = (e) => {
    e.preventDefault();
    setResult(
      amount > 0
        ? {
            ...computeNetPay(amount, gov, {
              calendar: days,
              profile,
              requiredMonthlyHours: calendarSummary.requiredMonthlyHours,
              defaultDailyHours: calendarSummary.defaultDailyHours,
              dayHours: calendarSummary.dayHours,
            }),
            gov,
            custom,
            payDates: calendarSummary.payDates,
          }
        : null,
    );
  };
  const displayedNet = result ? result.net - customTotal : 0;

  return (
    <main className="min-h-screen bg-[var(--paper)] px-4 py-5 text-[var(--ink)] sm:px-8 sm:py-8">
      <div className="mx-auto w-full max-w-6xl border-2 border-[var(--ink)] bg-[var(--paper)]">
        <header className="flex flex-col gap-5 border-b-2 border-[var(--ink)] bg-[var(--ink)] px-5 py-5 text-[var(--paper)] sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div>
            <p className="font-mono text-xs tracking-[0.16em] text-[#f04a23]">
              PH / PAYROLL WORKSHEET
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-[-0.06em] sm:text-6xl">
              Salary calculator
            </h1>
          </div>
          <p className="max-w-xs text-sm leading-6 text-[#f2efe6]/75">
            A practical estimate of monthly take-home pay, attendance changes,
            and cutoff amounts.
          </p>
        </header>

        <form onSubmit={submit}>
          <div className="grid border-b-2 border-[var(--ink)] lg:grid-cols-[1fr_1fr]">
            <section className="border-b-2 border-[var(--ink)] px-5 py-8 sm:px-8 lg:border-b-0 lg:border-r-2">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
                Monthly basic pay
              </p>
              <label
                htmlFor="salary"
                className="mt-5 block max-w-md text-xl font-bold leading-tight sm:text-2xl"
              >
                Enter your basic salary before deductions.
              </label>
              <div className="mt-8 flex items-baseline gap-3 border-b-4 border-[var(--ink)] pb-2 focus-within:border-[var(--orange)]">
                <span
                  aria-hidden="true"
                  className="font-mono text-4xl font-bold sm:text-6xl"
                >
                  ₱
                </span>
                <input
                  id="salary"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  value={salary}
                  onChange={(e) => {
                    if (/^\d*\.?\d{0,2}$/.test(e.target.value))
                      setSalary(e.target.value);
                  }}
                  className="field-sizing-content min-w-0 max-w-full flex-1 bg-transparent font-mono text-5xl font-bold tabular-nums outline-none placeholder:text-[var(--ink)]/25 sm:text-7xl"
                />
              </div>
              <p className="mt-4 max-w-sm text-sm leading-6 text-[var(--ink)]/65">
                Monthly amount in Philippine pesos. Calculation stays unchanged
                until you press Calculate pay.
              </p>
            </section>

            <aside
              aria-live="polite"
              className="bg-[var(--green)] px-5 py-8 text-[var(--paper)] sm:px-8"
            >
              <p className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[var(--paper)]/75">
                Estimated take-home pay
              </p>
              <p className="mt-5 font-mono text-5xl font-bold tracking-[-0.06em] tabular-nums sm:text-7xl">
                {result ? peso.format(displayedNet) : "₱ —"}
              </p>
              <p className="mt-2 text-sm text-[var(--paper)]/75">
                {result
                  ? "Per month after selected deductions"
                  : "Calculate to see your estimate"}
              </p>
              <div className="mt-8 border-t border-[var(--paper)]/40 pt-4 font-mono text-sm">
                {result ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[var(--paper)]/65">First cutoff</p>
                      <p className="mt-1 tabular-nums">
                        {peso.format(result.cutoffs.first)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--paper)]/65">Second cutoff</p>
                      <p className="mt-1 tabular-nums">
                        {peso.format(result.cutoffs.second - customTotal)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[var(--paper)]/75">
                    Two cutoff payments will appear here.
                  </p>
                )}
              </div>
            </aside>
          </div>

          <section className="border-b-2 border-[var(--ink)] px-5 py-8 sm:px-8">
            <div className="mb-7 flex flex-col gap-2 border-b border-[var(--rule)] pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
                  Attendance record
                </p>
                <h2 className="mt-2 text-3xl font-black tracking-[-0.04em]">
                  Work calendar
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-[var(--ink)]/65">
                Mark absences, holidays, overtime, and undertime for this pay
                period.
              </p>
            </div>
            <WorkCalendar
              value={days}
              onChange={setDays}
              onSummaryChange={setCalendarSummary}
            />
          </section>

          <details className="group border-b-2 border-[var(--ink)]" open>
            <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-5 text-xl font-bold sm:px-8 [&::-webkit-details-marker]:hidden">
              <span>Deduction settings</span>
              <span
                aria-hidden="true"
                className="font-mono text-2xl transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>

            <div className="grid gap-8 border-t-2 border-[var(--ink)] px-5 py-7 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
              <fieldset className="border-t border-[var(--rule)] pt-4">
                <legend className="text-lg font-bold">
                  Employment profile
                </legend>
                <select
                  value={profile}
                  onChange={(e) => setProfile(e.target.value)}
                  className="mt-4 w-full border-2 border-[var(--ink)] bg-transparent px-3 py-2 font-mono text-sm outline-none focus:border-[var(--cobalt)]"
                >
                  {Object.entries(PAYROLL_PROFILES).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
                </select>
                <div
                  aria-live="polite"
                  className="mt-4 border-y border-[var(--rule)] py-3 font-mono text-xs"
                >
                  <p className="font-bold text-[var(--ink)]">
                    Holiday treatment
                  </p>
                  <dl className="mt-2 grid gap-1 text-[var(--ink)]/70">
                    <div className="flex justify-between gap-3">
                      <dt>Regular holiday</dt>
                      <dd>
                        {percent(selectedProfile.regularHoliday)} total rate
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Special non-working</dt>
                      <dd>
                        {percent(selectedProfile.specialNonWorkingHoliday)}{" "}
                        total rate
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Rest day</dt>
                      <dd>{percent(selectedProfile.restDay)} total rate</dd>
                    </div>
                  </dl>
                  <p className="mt-3 font-bold text-[var(--ink)]">
                    Overtime treatment
                  </p>
                  <dl className="mt-2 grid gap-1 text-[var(--ink)]/70">
                    <div className="flex justify-between gap-3">
                      <dt>Regular day</dt>
                      <dd>
                        {percent(selectedProfile.regularOvertime)} hourly rate
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Holiday</dt>
                      <dd>
                        {percent(selectedProfile.holidayOvertime)} hourly rate
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Special / rest day</dt>
                      <dd>
                        {percent(selectedProfile.specialOvertime)} hourly rate
                      </dd>
                    </div>
                  </dl>
                </div>

                {profile === "government" && (
                  <p className="mt-3 max-w-sm text-sm leading-6 text-[var(--ink)]/65">
                    Government holiday and overtime treatment may depend on your
                    agency&apos;s CSC/DBM policy.
                  </p>
                )}
                <p className="mt-5 border-l-4 border-[var(--cobalt)] pl-3 font-mono text-sm">
                  Required hours this month:{" "}
                  {calendarSummary.requiredMonthlyHours}h
                </p>
              </fieldset>

              <div className="grid gap-8 border-t border-[var(--rule)] pt-4">
                <fieldset>
                  <legend className="text-lg font-bold">
                    Government deductions
                  </legend>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {ROWS.map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-3 border border-[var(--rule)] px-3 py-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={gov[key]}
                          onChange={(e) =>
                            setGov({ ...gov, [key]: e.target.checked })
                          }
                          className="size-4 accent-[var(--cobalt)]"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="text-lg font-bold">
                    Custom deductions per month
                  </legend>
                  {custom.length > 0 && (
                    <ul className="mt-4 divide-y divide-[var(--rule)] border-y border-[var(--ink)] font-mono text-sm">
                      {custom.map((c) => (
                        <li
                          key={c.id}
                          className="flex items-center justify-between gap-4 py-3"
                        >
                          <span className="truncate font-sans">{c.name}</span>
                          <span className="ml-auto tabular-nums">
                            {peso.format(c.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCustom(custom.filter((x) => x.id !== c.id))
                            }
                            className="text-xs font-bold underline hover:text-[var(--orange)]"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div
                    className="mt-4 grid gap-4 sm:grid-cols-[1fr_9rem_auto] sm:items-end"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom();
                      }
                    }}
                  >
                    <label className="flex flex-col gap-2 text-sm font-bold">
                      Name
                      <input
                        maxLength={40}
                        autoComplete="off"
                        value={draft.name}
                        onChange={(e) =>
                          setDraft({ ...draft, name: e.target.value })
                        }
                        className="border-2 border-[var(--ink)] bg-transparent px-3 py-2 font-normal outline-none focus:border-[var(--cobalt)]"
                      />
                    </label>
                    <label className="flex flex-col gap-2 text-sm font-bold">
                      Amount (₱)
                      <input
                        inputMode="decimal"
                        autoComplete="off"
                        value={draft.amount}
                        onChange={(e) => {
                          if (/^\d*\.?\d{0,2}$/.test(e.target.value))
                            setDraft({ ...draft, amount: e.target.value });
                        }}
                        className="border-2 border-[var(--ink)] bg-transparent px-3 py-2 font-mono tabular-nums outline-none focus:border-[var(--cobalt)]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={addCustom}
                      disabled={
                        !draft.name.trim() || !(Number(draft.amount) > 0)
                      }
                      className="border-2 border-[var(--ink)] px-4 py-2 text-sm font-bold hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      Add deduction
                    </button>
                  </div>
                </fieldset>
              </div>
            </div>
          </details>

          <div className="flex flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <button
              type="submit"
              disabled={!(amount > 0)}
              className="bg-[var(--orange)] px-7 py-4 text-lg font-black text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              Calculate pay
            </button>
            <p className="max-w-md text-sm leading-6 text-[var(--ink)]/65">
              Estimate only. Employee share; rates are unverified. Confirm
              current rates and employer policy before using this for payroll.
            </p>
          </div>
        </form>

        <section aria-live="polite" className="border-t-2 border-[var(--ink)]">
          {result && (
            <div className="grid gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_0.75fr]">
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
                  Calculation breakdown
                </p>
                <h2 className="mt-2 text-3xl font-black tracking-[-0.04em]">
                  Where the estimate comes from
                </h2>
                <dl className="mt-6 divide-y divide-[var(--rule)] border-y-2 border-[var(--ink)] font-mono text-sm">
                  <div className="flex justify-between gap-5 py-3">
                    <dt className="font-sans">Basic salary</dt>
                    <dd className="tabular-nums">{peso.format(amount)}</dd>
                  </div>
                  <div className="flex justify-between gap-5 py-3 text-[var(--ink)]/65">
                    <dt className="font-sans">Hourly rate</dt>
                    <dd className="tabular-nums">
                      {peso.format(result.hourlyRate)}
                    </dd>
                  </div>
                  {result.holidayPremium > 0 && (
                    <div className="flex justify-between gap-5 py-3 text-[var(--green)]">
                      <dt className="font-sans">Holiday premium</dt>
                      <dd className="tabular-nums">
                        + {peso.format(result.holidayPremium)}
                      </dd>
                    </div>
                  )}
                  {result.overtime > 0 && (
                    <div className="flex justify-between gap-5 py-3 text-[var(--green)]">
                      <dt className="font-sans">Overtime</dt>
                      <dd className="tabular-nums">
                        + {peso.format(result.overtime)}
                      </dd>
                    </div>
                  )}
                  {result.undertime > 0 && (
                    <div className="flex justify-between gap-5 py-3 text-[var(--ink)]/65">
                      <dt className="font-sans">Tardiness / undertime</dt>
                      <dd className="tabular-nums">
                        − {peso.format(result.undertime)}
                      </dd>
                    </div>
                  )}
                  {result.absence > 0 && (
                    <div className="flex justify-between gap-5 py-3 text-[var(--orange)]">
                      <dt className="font-sans">Absence</dt>
                      <dd className="tabular-nums">
                        − {peso.format(result.absence)}
                      </dd>
                    </div>
                  )}
                  {ROWS.filter(([key]) => result.gov[key]).map(
                    ([key, label]) => (
                      <div
                        key={key}
                        className="flex justify-between gap-5 py-3 text-[var(--ink)]/65"
                      >
                        <dt className="font-sans">{label}</dt>
                        <dd className="tabular-nums">
                          − {peso.format(result[key])}
                        </dd>
                      </div>
                    ),
                  )}
                  {result.custom.map((c) => (
                    <div
                      key={c.id}
                      className="flex justify-between gap-5 py-3 text-[var(--ink)]/65"
                    >
                      <dt className="truncate font-sans">{c.name}</dt>
                      <dd className="tabular-nums">
                        − {peso.format(c.amount)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="self-start border-2 border-[var(--ink)] bg-[var(--ink)] p-5 text-[var(--paper)] sm:p-6">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[var(--paper)]/65">
                  Payment schedule
                </p>
                <ul className="mt-5 divide-y divide-[var(--paper)]/25 border-y border-[var(--paper)]/40 font-mono text-sm">
                  {[
                    [result.payDates[0], result.cutoffs.first],
                    [result.payDates[1], result.cutoffs.second - customTotal],
                  ].map(([date, pay], i) => (
                    <li key={i} className="flex justify-between gap-4 py-4">
                      <span>
                        {date &&
                          new Date(`${date}T00:00:00`).toLocaleDateString(
                            "en-PH",
                            { dateStyle: "medium" },
                          )}
                      </span>
                      <span className="tabular-nums">{peso.format(pay)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 text-sm leading-6 text-[var(--paper)]/65">
                  Deductions are applied to the second cutoff unless the
                  calculation rules specify otherwise.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
