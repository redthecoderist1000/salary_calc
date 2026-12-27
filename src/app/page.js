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

  const addCustom = () => {
    const name = draft.name.trim();
    const value = Number(draft.amount);
    if (!name || !(value > 0)) return;
    setCustom([...custom, { id: Date.now(), name, amount: value }]);
    setDraft({ name: "", amount: "" });
  };
  const customTotal = result?.custom.reduce((sum, c) => sum + c.amount, 0) ?? 0;

  return (
    <main className="flex min-h-screen justify-center bg-[#e4e9e3] px-6 py-16 text-center font-[Georgia,serif] text-[#1d2b27]">
      <div className="w-full max-w-2xl">
        <form
          className="flex flex-col items-center gap-12"
          onSubmit={(e) => {
            e.preventDefault();
            setResult(
              amount > 0
                ? {
                    ...computeNetPay(amount, gov, {
                      calendar: days,
                      profile,
                      requiredMonthlyHours:
                        calendarSummary.requiredMonthlyHours,
                      defaultDailyHours: calendarSummary.defaultDailyHours,
                      dayHours: calendarSummary.dayHours,
                    }),
                    gov,
                    custom,
                    payDates: calendarSummary.payDates,
                  }
                : null,
            );
          }}
        >
          <div className="w-full">
            <label htmlFor="salary" className="block text-xl leading-8">
              What is your basic salary per month?
            </label>
            <div className="mt-6 flex items-baseline justify-center gap-3 border-b-4 border-[#1d2b27] pb-2 focus-within:border-[#0f6b4f]">
              <span aria-hidden="true" className="text-5xl sm:text-7xl">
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
                className="field-sizing-content max-w-full min-w-[4ch] bg-transparent text-center text-6xl tabular-nums outline-none placeholder:text-[#1d2b27]/25 sm:text-8xl"
              />
            </div>
          </div>

          <div className="w-full border-t border-[#1d2b27]/20 pt-12">
            <WorkCalendar
              value={days}
              onChange={setDays}
              onSummaryChange={setCalendarSummary}
            />
          </div>

          <details className="group w-full border-t border-[#1d2b27]/20 pt-6">
            <summary className="cursor-pointer list-none text-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b4f] [&::-webkit-details-marker]:hidden">
              Advanced options
              <span
                aria-hidden="true"
                className="ml-2 inline-block transition-transform group-open:rotate-90"
              >
                ›
              </span>
            </summary>

            <div className="mt-8 flex flex-col items-center gap-10">
              <fieldset className="flex flex-col items-center gap-3">
                <legend className="mb-3 text-lg">Employment profile</legend>
                <select
                  value={profile}
                  onChange={(e) => setProfile(e.target.value)}
                  className="border-b-2 border-[#1d2b27] bg-transparent px-2 py-1 text-base outline-none focus:border-[#0f6b4f]"
                >
                  {Object.entries(PAYROLL_PROFILES).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
                </select>
                <p className="max-w-sm text-sm text-[#1d2b27]/70">
                  Government holiday and overtime treatment may depend on your
                  agency&apos;s CSC/DBM policy.
                </p>
              </fieldset>

              <p className="text-base">
                Required working hours this month:{" "}
                {calendarSummary.requiredMonthlyHours}h
              </p>

              <fieldset className="flex flex-col items-center gap-3">
                <legend className="mb-3 text-lg">
                  Which government deductions apply to you?
                </legend>
                <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
                  {ROWS.map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 text-base"
                    >
                      <input
                        type="checkbox"
                        checked={gov[key]}
                        onChange={(e) =>
                          setGov({ ...gov, [key]: e.target.checked })
                        }
                        className="size-4 accent-[#0f6b4f]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="flex w-full flex-col items-center gap-4">
                <legend className="mb-3 text-lg">
                  Custom deductions, per month
                </legend>
                {custom.length > 0 && (
                  <ul className="w-full max-w-sm divide-y divide-[#1d2b27]/20 border-y border-[#1d2b27]/20 text-base">
                    {custom.map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between gap-4 py-2"
                      >
                        <span className="truncate">{c.name}</span>
                        <span className="tabular-nums">
                          {peso.format(c.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCustom(custom.filter((x) => x.id !== c.id))
                          }
                          className="px-2 text-[#1d2b27]/70 underline hover:text-[#1d2b27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b4f]"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div
                  className="flex flex-wrap items-end justify-center gap-4"
                  onKeyDown={(e) => {
                    // Enter would otherwise submit the salary form.
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustom();
                    }
                  }}
                >
                  <label className="flex flex-col gap-1 text-base">
                    Name
                    <input
                      maxLength={40}
                      autoComplete="off"
                      value={draft.name}
                      onChange={(e) =>
                        setDraft({ ...draft, name: e.target.value })
                      }
                      className="w-48 border-b-2 border-[#1d2b27] bg-transparent px-1 text-center outline-none focus:border-[#0f6b4f]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-base">
                    Amount (₱)
                    <input
                      inputMode="decimal"
                      autoComplete="off"
                      value={draft.amount}
                      onChange={(e) => {
                        if (/^\d*\.?\d{0,2}$/.test(e.target.value))
                          setDraft({ ...draft, amount: e.target.value });
                      }}
                      className="w-32 border-b-2 border-[#1d2b27] bg-transparent px-1 text-center tabular-nums outline-none focus:border-[#0f6b4f]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={addCustom}
                    disabled={!draft.name.trim() || !(Number(draft.amount) > 0)}
                    className="border border-[#1d2b27]/30 px-3 py-1.5 text-base hover:border-[#1d2b27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b4f] disabled:opacity-30"
                  >
                    Add deduction
                  </button>
                </div>
              </fieldset>
            </div>
          </details>

          <button
            type="submit"
            disabled={!(amount > 0)}
            className="bg-[#1d2b27] px-8 py-3 text-lg text-[#e4e9e3] transition-colors hover:bg-[#0f6b4f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b4f] disabled:opacity-30"
          >
            Calculate
          </button>
        </form>

        <section aria-live="polite" className="mt-12">
          {result && (
            <>
              <dl className="mx-auto max-w-md divide-y divide-[#1d2b27]/20 border-y border-[#1d2b27]/20 text-lg">
                <div className="flex justify-between py-3">
                  <dt>Basic salary</dt>
                  <dd className="tabular-nums">{peso.format(amount)}</dd>
                </div>
                <div className="flex justify-between py-3 text-[#1d2b27]/70">
                  <dt>Hourly rate</dt>
                  <dd className="tabular-nums">
                    {peso.format(result.hourlyRate)}
                  </dd>
                </div>
                {result.holidayPremium > 0 && (
                  <div className="flex justify-between py-3 text-[#0f6b4f]">
                    <dt>Holiday premium</dt>
                    <dd className="tabular-nums">
                      + {peso.format(result.holidayPremium)}
                    </dd>
                  </div>
                )}
                {result.overtime > 0 && (
                  <div className="flex justify-between py-3 text-[#0f6b4f]">
                    <dt>Overtime</dt>
                    <dd className="tabular-nums">
                      + {peso.format(result.overtime)}
                    </dd>
                  </div>
                )}
                {result.undertime > 0 && (
                  <div className="flex justify-between py-3 text-[#1d2b27]/70">
                    <dt>Tardiness / undertime</dt>
                    <dd className="tabular-nums">
                      − {peso.format(result.undertime)}
                    </dd>
                  </div>
                )}
                {result.absence > 0 && (
                  <div className="flex justify-between py-3 text-[#1d2b27]/70">
                    <dt>Absence</dt>
                    <dd className="tabular-nums">
                      − {peso.format(result.absence)}
                    </dd>
                  </div>
                )}
                {ROWS.filter(([key]) => result.gov[key]).map(([key, label]) => (
                  <div
                    key={key}
                    className="flex justify-between py-3 text-[#1d2b27]/70"
                  >
                    <dt>{label}</dt>
                    <dd className="tabular-nums">
                      − {peso.format(result[key])}
                    </dd>
                  </div>
                ))}
                {result.custom.map((c) => (
                  <div
                    key={c.id}
                    className="flex justify-between py-3 text-[#1d2b27]/70"
                  >
                    <dt>{c.name}</dt>
                    <dd className="tabular-nums">− {peso.format(c.amount)}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-lg text-[#1d2b27]/70">
                Net pay per month
              </p>
              <p className="text-5xl tabular-nums text-[#0f6b4f] sm:text-6xl">
                {peso.format(result.net - customTotal)}
              </p>
              <ul className="mx-auto mt-8 max-w-md divide-y divide-[#1d2b27]/20 border-y border-[#1d2b27]/20 text-lg">
                {[
                  [result.payDates[0], result.cutoffs.first],
                  [result.payDates[1], result.cutoffs.second - customTotal],
                ].map(([date, pay], i) => (
                  <li key={i} className="flex justify-between py-3">
                    <span>
                      {date &&
                        new Date(`${date}T00:00:00`).toLocaleDateString(
                          "en-PH",
                          {
                            dateStyle: "medium",
                          },
                        )}
                    </span>
                    <span className="tabular-nums">{peso.format(pay)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm text-[#1d2b27]/60">
                Estimate only. Employee share; rates unverified.
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
