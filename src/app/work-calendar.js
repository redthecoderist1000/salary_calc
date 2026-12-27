"use client";

import { useEffect, useState } from "react";

const TYPES = [
  { id: "regular", label: "Regular day", mark: "", cell: "" },
  {
    id: "weekend",
    label: "Weekend",
    mark: "W",
    cell: "bg-[var(--rule)]/35 text-[var(--ink)]/65",
  },
  {
    id: "holiday",
    label: "Regular holiday",
    mark: "H",
    cell: "bg-[var(--cobalt)] text-[var(--paper)]",
  },
  {
    id: "special",
    label: "Special non-working holiday",
    mark: "S",
    cell: "text-[var(--cobalt)] shadow-[inset_0_0_0_3px_var(--cobalt)]",
  },
  {
    id: "dayoff",
    label: "Day off",
    mark: "×",
    cell: "bg-[var(--ink)]/5 text-[var(--ink)]/40 line-through",
  },
];
const BY_ID = Object.fromEntries(TYPES.map((t) => [t.id, t]));
const WEEKDAYS = [
  ["S", "Sunday"],
  ["M", "Monday"],
  ["T", "Tuesday"],
  ["W", "Wednesday"],
  ["T", "Thursday"],
  ["F", "Friday"],
  ["S", "Saturday"],
];
const pad = (n) => String(n).padStart(2, "0");
const CWW_HOURS = 10;
const STD_HOURS = 8;
const OFF_DAYS = WEEKDAYS.slice(1, 6).map(([, full], i) => [i + 1, full]);
const isHoliday = (t) => t === "holiday" || t === "special";
const keyOf = (dt) =>
  `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;

const attendanceMark = ({ absent, ot, ut }) =>
  absent
    ? "A"
    : [ot > 0 && `+${ot}h`, ut > 0 && `−${ut}h`].filter(Boolean).join(" ");
const attendanceText = ({ absent, ot, ut }) =>
  absent
    ? "absent"
    : [ot > 0 && `${ot} hours overtime`, ut > 0 && `${ut} hours undertime`]
        .filter(Boolean)
        .join(", ") || "present";
const longDate = (key) =>
  new Date(`${key}T00:00:00`).toLocaleDateString("en-PH", {
    dateStyle: "medium",
  });

const field =
  "border-2 border-[var(--ink)] bg-transparent px-2 py-1 text-center outline-none focus:border-[var(--cobalt)]";
const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt)]";

// value: { "YYYY-MM-DD": { type?, hours?, absent?, ot?, ut? } }; hours is the required hours for that day.
// ot and ut are hours and may both be set. Days default to present, and to weekend or regular when no type is set.
export default function WorkCalendar({ value, onChange, onSummaryChange }) {
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(null);
  const [panel, setPanel] = useState(null);
  const [cww, setCww] = useState(false);
  const [cwwOff, setCwwOff] = useState(5);

  // Today's date must be read after mount; reading it during prerender is rejected by Next.js.
  useEffect(() => {
    const now = new Date();
    // Hydration-safe initialization intentionally updates state after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setView({ y: now.getFullYear(), m: now.getMonth() });
  }, []);

  const y = view?.y;
  const m = view?.m;
  const first = view ? new Date(y, m, 1).getDay() : 0;
  const days = view
    ? Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
        const d = i + 1;
        const wd = (first + i) % 7;
        const weekend = wd === 0 || wd === 6;
        const key = `${y}-${pad(m + 1)}-${pad(d)}`;
        const entry = value[key] ?? {};
        const storedType = entry.type === "off" ? "dayoff" : entry.type;
        const type =
          storedType ??
          (cww && wd === cwwOff ? "dayoff" : weekend ? "weekend" : "regular");
        // Looked up by date so a week spanning two months still sees its off-day holiday.
        const offKey = keyOf(new Date(y, m, d - wd + cwwOff));
        const baseHours = !cww
          ? STD_HOURS
          : isHoliday(value[offKey]?.type)
            ? STD_HOURS
            : CWW_HOURS;
        return { d, key, entry, type, baseHours };
      })
    : [];

  const requiredMonthlyHours = days.reduce(
    (total, { type, entry, baseHours }) => {
      if (["weekend", "holiday", "special", "dayoff"].includes(type))
        return total;
      if (entry.hours !== undefined)
        return total + Math.max(0, Number(entry.hours) || 0);
      return total + (type === "regular" ? baseHours : 0);
    },
    0,
  );

  // Serialized so the effect below doesn't refire on every render.
  const dayHoursJson = JSON.stringify(
    Object.fromEntries(
      days.map(({ key, type, entry, baseHours }) => [
        key,
        ["weekend", "holiday", "special", "dayoff"].includes(type)
          ? 0
          : Math.max(0, Number(entry.hours ?? baseHours) || 0),
      ]),
    ),
  );

  useEffect(() => {
    const dayHours = JSON.parse(dayHoursJson);
    const keys = Object.keys(dayHours);
    // The 30th falls back to month end in February; non-working cutoffs pay on the last working day before.
    const payDate = (cutoff) => {
      let i = Math.min(cutoff, keys.length) - 1;
      while (i > 0 && dayHours[keys[i]] === 0) i--;
      return keys[i];
    };
    onSummaryChange?.({
      requiredMonthlyHours,
      defaultDailyHours: cww ? CWW_HOURS : STD_HOURS,
      dayHours,
      payDates: keys.length ? [payDate(15), payDate(30)] : [],
    });
  }, [cww, dayHoursJson, onSummaryChange, requiredMonthlyHours]);

  if (!view) return null;

  const counts = Object.fromEntries(TYPES.map((t) => [t.id, 0]));
  let absent = 0;
  let overtime = 0;
  let undertime = 0;
  for (const { type, entry } of days) {
    counts[type]++;
    if (entry.absent) absent++;
    if (entry.ot > 0) overtime += entry.ot;
    if (entry.ut > 0) undertime += entry.ut;
  }
  const adjustments = Object.entries(value)
    .filter(([, e]) => e.ot > 0 || e.ut > 0)
    .sort(([a], [b]) => a.localeCompare(b));

  const applyEdit = (key) => {
    const next = { ...value[key], type: edit.type };
    const h =
      edit.type !== "regular" || edit.hours === "" ? NaN : Number(edit.hours);
    if (h >= 0 && h <= 24) next.hours = h;
    else delete next.hours;
    onChange({ ...value, [key]: next });
  };
  // present -> absent -> +1h overtime (form opens to adjust) -> back to present
  const cycle = (key) => {
    const prev = value[key] ?? {};
    if (prev.ot > 0 || prev.ut > 0) {
      onChange({ ...value, [key]: { ...prev, ot: 0, ut: 0 } });
      setPanel((p) => (p?.date === key ? null : p));
    } else if (prev.absent) {
      onChange({ ...value, [key]: { ...prev, absent: false, ot: 1, ut: 0 } });
      setEdit(null);
      setPanel({ date: key, ot: "1", ut: "0" });
    } else {
      onChange({ ...value, [key]: { ...prev, absent: true } });
    }
  };

  const ot = Number(panel?.ot);
  const ut = Number(panel?.ut);
  const canSave =
    panel && ot >= 0 && ut >= 0 && ot <= 24 && ut <= 24 && ot + ut > 0;
  const saveAdjustment = () => {
    if (!canSave) return;
    const prev = value[panel.date] ?? {};
    onChange({ ...value, [panel.date]: { ...prev, absent: false, ot, ut } });
    setPanel(null);
  };

  const go = (step) =>
    setView(({ y, m }) => {
      const t = new Date(y, m + step, 1);
      return { y: t.getFullYear(), m: t.getMonth() };
    });

  const toggleEdit = () => {
    setPanel(null);
    setEdit(edit ? null : { type: "regular", hours: "" });
  };

  const refreshView = () => {
    const now = new Date();
    setView({ y: now.getFullYear(), m: now.getMonth() });
  };

  const hoursDiffer = (e, base) => e.hours !== undefined && e.hours !== base;

  const navBtn = `h-10 w-10 border-2 border-[var(--ink)] font-mono text-2xl leading-none hover:bg-[var(--ink)] hover:text-[var(--paper)] ${focusRing}`;
  const outlineBtn = `border-2 border-[var(--ink)] px-3 py-1.5 text-base hover:bg-[var(--ink)] hover:text-[var(--paper)] ${focusRing}`;

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xl font-bold">
          Every day starts as present. Click a day to mark it absent, click
          again to add overtime or undertime, and again to reset.
        </legend>
        <p className="max-w-2xl text-sm leading-6 text-[var(--ink)]/65">
          To set a day type or required hours, press Edit date, then click the
          days.
        </p>
        <div className="flex flex-wrap items-end gap-4">
          <button
            type="button"
            aria-label="Refresh work calendar to the current month"
            title="Refresh work calendar to the current month"
            onClick={refreshView}
            className={navBtn}
          >
            ↻
          </button>
          <label className="flex items-center gap-2 border border-[var(--rule)] px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={cww}
              onChange={(e) => setCww(e.target.checked)}
            />
            Compressed workweek (4 days × 10h)
          </label>
          {cww && (
            <label className="flex flex-col gap-1 text-sm">
              CWW non-working day
              <select
                value={cwwOff}
                onChange={(e) => setCwwOff(Number(e.target.value))}
                className={field}
              >
                {OFF_DAYS.map(([i, name]) => (
                  <option key={i} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            aria-pressed={!!edit}
            onClick={toggleEdit}
            className={`border border-[#1d2b27]/30 px-3 py-1.5 text-base aria-pressed:border-[#1d2b27] aria-pressed:bg-[#1d2b27] aria-pressed:text-[#e4e9e3] ${focusRing}`}
          >
            Edit date
          </button>
        </div>
      </fieldset>

      <div className="relative w-full max-w-2xl">
        <div className="flex items-center justify-between border-y-2 border-[var(--ink)] py-3">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => go(-1)}
            className={navBtn}
          >
            ‹
          </button>
          <p aria-live="polite" className="font-mono text-lg font-bold">
            {new Date(y, m, 1).toLocaleDateString("en-PH", {
              month: "long",
              year: "numeric",
            })}
          </p>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => go(1)}
            className={navBtn}
          >
            ›
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map(([short, full], i) => (
            <abbr
              key={i}
              title={full}
              className="py-1 text-center font-mono text-xs font-bold text-[var(--ink)]/60 no-underline"
            >
              {short}
            </abbr>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={`gap-${i}`} />
          ))}
          {days.map(({ d, key, type, entry, baseHours }) => (
            <button
              key={key}
              type="button"
              onClick={() => (edit ? applyEdit(key) : cycle(key))}
              aria-label={`${longDate(key)}, ${BY_ID[type].label}, ${attendanceText(entry)}${hoursDiffer(entry, baseHours) ? `, ${entry.hours} required hours` : ""}`}
              className={`relative aspect-square min-h-10 border border-[var(--ink)]/15 text-lg font-mono tabular-nums select-none hover:outline hover:outline-2 hover:outline-[var(--orange)] focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-[var(--cobalt)] ${entry.absent ? "bg-[var(--orange)] text-[var(--ink)]" : BY_ID[type].cell}`}
            >
              {d}
              <span
                aria-hidden="true"
                className="absolute top-0.5 left-1 text-[9px]"
              >
                {hoursDiffer(entry, baseHours) ? `${entry.hours}h` : ""}
              </span>
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-1 text-[10px]"
              >
                {BY_ID[type].mark}
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0.5 text-[9px] leading-none font-bold whitespace-nowrap"
              >
                {attendanceMark(entry)}
              </span>
            </button>
          ))}
        </div>

        <p className="mt-4 flex flex-wrap gap-x-6 border-b border-[var(--rule)] pb-4 font-mono text-sm text-[var(--ink)]/70">
          <span>
            Absent <span className="tabular-nums">{absent}</span>
          </span>
          <span>
            Overtime <span className="tabular-nums">{overtime}h</span>
          </span>
          <span>
            Undertime <span className="tabular-nums">{undertime}h</span>
          </span>
        </p>

        <div
          className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[var(--ink)]/70"
          aria-label="Calendar legend"
        >
          {TYPES.map((type) => (
            <span key={type.id} className="flex items-center gap-1.5">
              <span
                className={`inline-flex size-4 items-center justify-center border border-[var(--ink)]/30 text-[10px] ${type.cell}`}
                aria-hidden="true"
              >
                {type.mark || "·"}
              </span>
              {type.label}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span
              className="inline-flex size-4 items-center justify-center bg-[var(--orange)] text-[10px]"
              aria-hidden="true"
            >
              A
            </span>
            Absent
          </span>
        </div>

        {edit && (
          <div
            role="group"
            aria-label="Edit date"
            className="mt-6 flex flex-col items-start gap-4 border-2 border-[var(--cobalt)] bg-[var(--paper)] p-4 text-left lg:absolute lg:top-20 lg:left-full lg:mt-0 lg:ml-8 lg:w-56"
            onKeyDown={(e) => {
              // Enter would otherwise submit the surrounding salary form.
              if (e.key === "Enter") e.preventDefault();
            }}
          >
            <label className="flex w-full min-w-0 flex-col gap-1 text-base">
              Date type
              <select
                value={edit.type}
                onChange={(e) => setEdit({ ...edit, type: e.target.value })}
                className={`${field} w-full min-w-0 max-w-full`}
              >
                {TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({counts[t.id]})
                  </option>
                ))}
              </select>
            </label>
            {edit.type === "regular" && (
              <label className="flex flex-col gap-1 text-base">
                Required hours
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="24"
                  step="0.5"
                  placeholder={String(cww ? CWW_HOURS : STD_HOURS)}
                  value={edit.hours}
                  onChange={(e) => setEdit({ ...edit, hours: e.target.value })}
                  className={`${field} w-24 tabular-nums`}
                />
              </label>
            )}
            <p className="text-sm text-[var(--ink)]/70">
              Now click the days to apply.
            </p>
            <button
              type="button"
              onClick={() => setEdit(null)}
              className={outlineBtn}
            >
              Done
            </button>
          </div>
        )}

        {panel && (
          <div
            role="group"
            aria-label="Overtime and undertime"
            className="mt-6 flex flex-col items-start gap-4 border-2 border-[var(--orange)] bg-[var(--paper)] p-4 text-left lg:absolute lg:top-20 lg:left-full lg:mt-0 lg:ml-8 lg:w-56"
            onKeyDown={(e) => {
              // Enter would otherwise submit the surrounding salary form.
              if (e.key === "Enter") {
                e.preventDefault();
                saveAdjustment();
              }
            }}
          >
            <div className="flex flex-col gap-1 text-base">
              Date
              <span className="border-b-2 border-[var(--rule)] px-1">
                {longDate(panel.date)}
              </span>
            </div>
            <label className="flex flex-col gap-1 text-base">
              Overtime hours
              <input
                type="number"
                inputMode="decimal"
                min="0"
                max="24"
                step="0.5"
                value={panel.ot}
                autoFocus
                onChange={(e) => setPanel({ ...panel, ot: e.target.value })}
                className={`${field} w-24 tabular-nums`}
              />
            </label>
            <label className="flex flex-col gap-1 text-base">
              Undertime hours
              <input
                type="number"
                inputMode="decimal"
                min="0"
                max="24"
                step="0.5"
                value={panel.ut}
                onChange={(e) => setPanel({ ...panel, ut: e.target.value })}
                className={`${field} w-24 tabular-nums`}
              />
            </label>
            <button
              type="button"
              onClick={saveAdjustment}
              disabled={!canSave}
              className={`bg-[var(--orange)] px-4 py-1.5 text-base font-bold text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:opacity-30 ${focusRing}`}
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setPanel(null)}
              className={outlineBtn}
            >
              Close
            </button>
          </div>
        )}
      </div>

      {adjustments.length > 0 && (
        <ul className="w-full max-w-2xl divide-y divide-[var(--rule)] border-y-2 border-[var(--ink)] text-sm">
          {adjustments.map(([key, { ot, ut }]) => (
            <li
              key={key}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <span>{longDate(key)}</span>
              <span className="tabular-nums">
                {[ot > 0 && `Overtime ${ot}h`, ut > 0 && `Undertime ${ut}h`]
                  .filter(Boolean)
                  .join(", ")}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...value, [key]: { ...value[key], ot: 0, ut: 0 } })
                }
                className={`px-2 text-[#1d2b27]/70 underline hover:text-[#1d2b27] ${focusRing}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
