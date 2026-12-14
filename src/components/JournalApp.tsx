"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { logoutAction } from "@/app/(frontend)/auth-actions";
import {
  formatJournalDate,
  getLocalIsoDate,
  toIsoDate,
  type JournalEntryRecord,
} from "@/lib/journal";
import { createClient } from "@/utils/supabase/client";

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type SaveStatus = "idle" | "saving" | "saved" | "error";

function CalendarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path
        d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path
        d="M5 12h13M14 7l5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function getCalendarCells(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = Array(firstDay).fill(null);

  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
  while (cells.length < 42) cells.push(null);

  return cells;
}

function buildEntriesMap(entries: JournalEntryRecord[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const entry of entries) {
    if (entry.content.trim().length > 0) {
      map[entry.entry_date] = entry.content;
    }
  }
  return map;
}

function MonthGrid({
  year,
  month,
  today,
  compact = false,
  entriesByDate,
  onSelect,
  onSelectDate,
}: {
  year: number;
  month: number;
  today: Date | null;
  compact?: boolean;
  entriesByDate: Record<string, string>;
  onSelect?: () => void;
  onSelectDate?: (isoDate: string) => void;
}) {
  return (
    <div className={compact ? "mini-month" : "month-calendar"} onClick={onSelect}>
      {compact && <h3>{monthNames[month]}</h3>}
      <div className="calendar-weekdays" aria-hidden="true">
        {weekDays.map((day) => (
          <span key={day}>{compact ? day[0] : day}</span>
        ))}
      </div>
      <div className="calendar-grid">
        {getCalendarCells(year, month).map((day, index) => {
          if (!day) {
            return <div className="calendar-cell" key={`${month}-${index}`} />;
          }

          const cellIso = toIsoDate(year, month, day);
          const entryText = entriesByDate[cellIso] ?? "";
          const hasEntry = entryText.trim().length > 0;
          const isToday =
            today !== null &&
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear();

          const className = `calendar-cell${isToday ? " is-today" : ""}${hasEntry ? " has-entry" : ""}`;

          if (compact || !onSelectDate) {
            return (
              <div className={className} key={`${month}-${index}`}>
                <span>{day}</span>
                {hasEntry && <i className="calendar-entry-dot" aria-hidden="true" />}
              </div>
            );
          }

          return (
            <button
              type="button"
              className={className}
              key={`${month}-${index}`}
              onClick={() => onSelectDate(cellIso)}
              aria-label={
                hasEntry
                  ? `View journal entry for ${monthNames[month]} ${day}, ${year}`
                  : `Write journal entry for ${monthNames[month]} ${day}, ${year}`
              }
            >
              <span>{day}</span>
              {hasEntry && <i className="calendar-entry-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function JournalApp({
  initialName,
  userId,
  initialEntries,
}: {
  initialName: string;
  userId: string;
  initialEntries: JournalEntryRecord[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [page, setPage] = useState<"morning" | "check-in" | "calendar">("morning");
  const [entryOrigin, setEntryOrigin] = useState<"morning" | "calendar">("morning");
  const [transitionPhase, setTransitionPhase] = useState<"visible" | "out" | "in">("visible");
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  const todayIso = currentTime ? getLocalIsoDate(currentTime) : null;
  const formattedToday = todayIso ? formatJournalDate(todayIso) : "\u00A0";

  const [entriesByDate, setEntriesByDate] = useState<Record<string, string>>(() =>
    buildEntriesMap(initialEntries),
  );
  const [activeDateIso, setActiveDateIso] = useState<string>("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const [calendarDate, setCalendarDate] = useState<Date | null>(null);
  const [calendarView, setCalendarView] = useState<"month" | "year">("month");

  const draftsRef = useRef<Record<string, string>>(buildEntriesMap(initialEntries));
  const savedRef = useRef<Record<string, string>>(buildEntriesMap(initialEntries));
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const now = new Date();
    setCurrentTime(now);
    setCalendarDate((prev) => prev ?? new Date(now.getFullYear(), now.getMonth(), 1));

    const timer = window.setInterval(() => setCurrentTime(new Date()), 1000);

    return () => window.clearInterval(timer);
  }, []);

  const persistEntry = useCallback(
    async (dateIso: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
        setSaveStatus("error");
        return;
      }

      const rawContent = draftsRef.current[dateIso] ?? "";
      const content = rawContent.slice(0, 50000);
      const previouslySaved = savedRef.current[dateIso] ?? "";

      if (content === previouslySaved) {
        return;
      }

      setSaveStatus("saving");

      if (content.trim().length === 0) {
        if (previouslySaved.trim().length === 0) {
          setSaveStatus("idle");
          return;
        }

        const { error } = await supabase
          .from("journal_entries")
          .delete()
          .eq("user_id", userId)
          .eq("entry_date", dateIso);

        if (error) {
          setSaveStatus("error");
          return;
        }

        delete savedRef.current[dateIso];
        setSaveStatus("saved");
        return;
      }

      const { error } = await supabase.from("journal_entries").upsert(
        {
          user_id: userId,
          entry_date: dateIso,
          content,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,entry_date" },
      );

      if (error) {
        setSaveStatus("error");
        return;
      }

      savedRef.current[dateIso] = content;
      setSaveStatus("saved");
    },
    [supabase, userId],
  );

  const flushPendingSave = useCallback(
    async (dateIso: string) => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      await persistEntry(dateIso);
    },
    [persistEntry],
  );

  const syncEntriesFromSupabase = useCallback(async () => {
    const { data, error } = await supabase
      .from("journal_entries")
      .select("entry_date, content")
      .eq("user_id", userId)
      .order("entry_date", { ascending: false });

    if (error || !data) return;

    const freshMap = buildEntriesMap(
      data.map((row) => ({
        entry_date: String(row.entry_date),
        content: row.content ?? "",
      })),
    );

    savedRef.current = { ...freshMap };

    setEntriesByDate((prev) => {
      const merged = { ...freshMap };
      // Preserve any unsaved local edits if a draft differs from saved
      for (const [dateKey, draftVal] of Object.entries(draftsRef.current)) {
        if (draftVal !== (freshMap[dateKey] ?? "")) {
          if (draftVal.trim().length > 0) {
            merged[dateKey] = draftVal;
          } else {
            delete merged[dateKey];
          }
        }
      }
      return Object.keys(merged).length === Object.keys(prev).length &&
        Object.keys(merged).every((k) => merged[k] === prev[k])
        ? prev
        : merged;
    });
  }, [supabase, userId]);

  useEffect(() => {
    if (page !== "check-in") return;

    const handleVisibilityOrHide = () => {
      if (document.visibilityState === "hidden") {
        void flushPendingSave(activeDateIso);
      }
    };

    const handlePageHide = () => {
      void flushPendingSave(activeDateIso);
    };

    document.addEventListener("visibilitychange", handleVisibilityOrHide);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrHide);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [activeDateIso, flushPendingSave, page]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const hours = currentTime?.getHours() ?? null;
  const systemTime =
    currentTime && hours !== null
      ? `${hours % 12 || 12}:${String(currentTime.getMinutes()).padStart(2, "0")} ${
          hours >= 12 ? "PM" : "AM"
        }`
      : "\u00A0";

  const transitionTo = (nextPage: "morning" | "check-in" | "calendar") => {
    if (transitionPhase !== "visible") return;
    if (nextPage === "calendar") {
      void syncEntriesFromSupabase();
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPage(nextPage);
      return;
    }

    setTransitionPhase("out");
    window.setTimeout(() => {
      setPage(nextPage);
      setTransitionPhase("in");
      window.setTimeout(() => setTransitionPhase("visible"), 40);
    }, 420);
  };

  const openCheckInForDate = (dateIso: string, origin: "morning" | "calendar") => {
    setActiveDateIso(dateIso);
    setEntryOrigin(origin);
    setSaveStatus(
      (draftsRef.current[dateIso] ?? "") === (savedRef.current[dateIso] ?? "") ? "idle" : "saving",
    );
    transitionTo("check-in");
  };

  const handleEntryChange = (nextValue: string) => {
    draftsRef.current[activeDateIso] = nextValue;
    setEntriesByDate((prev) => {
      if (nextValue.trim().length === 0) {
        if (!(activeDateIso in prev)) return prev;
        const copy = { ...prev };
        delete copy[activeDateIso];
        return copy;
      }
      return { ...prev, [activeDateIso]: nextValue };
    });

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    setSaveStatus("saving");
    const targetIso = activeDateIso;
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void persistEntry(targetIso);
    }, 600);
  };

  const handleBackFromCheckIn = async () => {
    await flushPendingSave(activeDateIso);
    transitionTo(entryOrigin);
  };

  const moveMonth = (amount: number) => {
    setCalendarDate((date) => {
      const base = date ?? new Date();
      return new Date(base.getFullYear(), base.getMonth() + amount, 1);
    });
  };

  if (page === "calendar") {
    const activeCalendarDate = calendarDate ?? currentTime ?? new Date();
    const year = activeCalendarDate.getFullYear();
    const month = activeCalendarDate.getMonth();

    return (
      <main className={`morning-shell calendar-page page-${transitionPhase}`}>
        <button className="back-button calendar-back" type="button" onClick={() => transitionTo("morning")}>
          <span aria-hidden="true">←</span>
          Morning
        </button>

        <button
          className="zoom-button"
          type="button"
          onClick={() => setCalendarView((view) => (view === "month" ? "year" : "month"))}
          aria-label={calendarView === "month" ? "Zoom out to year view" : "Zoom in to month view"}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            {calendarView === "month" ? (
              <path
                d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            )}
          </svg>
          {calendarView === "month" ? "Year view" : "Month view"}
        </button>

        {calendarView === "month" ? (
          <section className="calendar-content" aria-label={`${monthNames[month]} ${year} calendar`}>
            <div className="calendar-heading">
              <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">
                ←
              </button>
              <div>
                <p>{year}</p>
                <h1>{monthNames[month]}</h1>
              </div>
              <div className="calendar-star" aria-hidden="true" />
              <button type="button" onClick={() => moveMonth(1)} aria-label="Next month">
                →
              </button>
            </div>
            <MonthGrid
              year={year}
              month={month}
              today={currentTime}
              entriesByDate={entriesByDate}
              onSelectDate={(iso) => openCheckInForDate(iso, "calendar")}
            />
          </section>
        ) : (
          <section className="year-content" aria-label={`${year} yearly calendar`}>
            <header>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(year - 1, month, 1))}
                aria-label="Previous year"
              >
                ←
              </button>
              <div>
                <p>A year of wonderful moments</p>
                <h1>{year}</h1>
              </div>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(year + 1, month, 1))}
                aria-label="Next year"
              >
                →
              </button>
            </header>
            <div className="year-grid">
              {monthNames.map((name, monthIndex) => (
                <button
                  type="button"
                  className="mini-month-button"
                  key={name}
                  onClick={() => {
                    setCalendarDate(new Date(year, monthIndex, 1));
                    setCalendarView("month");
                  }}
                  aria-label={`Open ${name} ${year}`}
                >
                  <MonthGrid
                    year={year}
                    month={monthIndex}
                    today={currentTime}
                    compact
                    entriesByDate={entriesByDate}
                  />
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    );
  }

  if (page === "check-in") {
    const activeFormattedDate = formatJournalDate(activeDateIso);
    const activeEntryText = entriesByDate[activeDateIso] ?? "";
    const statusLabel =
      saveStatus === "saving"
        ? "Saving…"
        : saveStatus === "saved"
          ? "Saved"
          : saveStatus === "error"
            ? "Could not save"
            : null;

    return (
      <main className={`morning-shell next-page page-${transitionPhase}`}>
        <div className="ambient ambient-one" />
        <div className="ambient ambient-two" />
        <button className="back-button" type="button" onClick={handleBackFromCheckIn}>
          <span aria-hidden="true">←</span>
          {entryOrigin === "calendar" ? "Calendar" : "Morning"}
        </button>
        <time className="entry-date" dateTime={activeDateIso}>
          {activeFormattedDate}
          {statusLabel && (
            <span
              className={`entry-save-status${saveStatus === "error" ? " is-error" : ""}`}
              aria-live="polite"
            >
              {" · "}
              {statusLabel}
            </span>
          )}
        </time>
        <section className="writing-page" aria-labelledby="entry-title">
          <h1 id="entry-title" className="sr-only">
            Morning journal entry
          </h1>
          <label className="sr-only" htmlFor="journal-entry">
            Write ahead
          </label>
          <textarea
            id="journal-entry"
            className="journal-entry"
            value={activeEntryText}
            maxLength={50000}
            onChange={(event) => handleEntryChange(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
                event.preventDefault();
                void flushPendingSave(activeDateIso);
              }
            }}
            placeholder="Begin here..."
            autoFocus
          />
        </section>
      </main>
    );
  }

  return (
    <main className={`morning-shell page-${transitionPhase}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />

      <header className="site-header">
        <div className="header-left">
          <time className="top-date" dateTime={todayIso ?? undefined}>
            {formattedToday}
          </time>
          <a className="wordmark" href="/" aria-label="Daylight journal home">
            <span>.</span>
          </a>
        </div>

        <div className="header-actions">
          <time
            className="day-marker"
            dateTime={currentTime?.toISOString()}
            aria-label={currentTime ? `Current system time: ${systemTime}` : undefined}
          >
            {systemTime}
          </time>
          <form action={logoutAction}>
            <button className="logout-button" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </header>

      <section className="hero" aria-labelledby="morning-greeting">
        <p className="eyebrow">Good job for checking in</p>
        <h1 id="morning-greeting">
          Good morning
          <span>{initialName}</span>
        </h1>
        <p className="intro" />
        <button
          className="journal-button"
          type="button"
          onClick={() => openCheckInForDate(todayIso ?? getLocalIsoDate(), "morning")}
        >
          <span className="journal-button-label">How was your day?</span>
          <span className="button-icon">
            <ArrowRight />
          </span>
        </button>
      </section>

      <div className="horizon" aria-hidden="true">
        <div className="ripple ripple-one" />
        <div className="ripple ripple-two" />
        <div className="ripple ripple-three" />
      </div>

      <p className="date-stamp">
        <span>created by Trisha</span>
        <span aria-hidden="true">·</span>
        <span></span>
      </p>
      <button className="calendar-launcher" type="button" onClick={() => transitionTo("calendar")}>
        <CalendarIcon />
        <span>Calendar</span>
      </button>
    </main>
  );
}
