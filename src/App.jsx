import { useEffect, useMemo, useRef, useState } from "react";

const DATA = {
  theatre: {
    id: "theatre",
    venue: "Harbour Lane Community Theatre",
    title: "The Lamplighters",
    when: "Sun 20 Dec, 6:30 PM · Main stage",
    focal: "Stage",
    currency: "INR",
    other: "lecture",
    tiers: [
      { id: "premier", label: "Premier", price: 650 },
      { id: "stalls", label: "Stalls", price: 450 },
      { id: "balcony", label: "Balcony", price: 300 },
    ],
    rows: [
      { label: "A", tier: "premier", seats: "...xx|x...." },
      { label: "B", tier: "premier", seats: "x....|...xx" },
      { label: "C", tier: "premier", seats: ".xx..|....." },
      { label: "D", tier: "stalls", seats: ".....|xxx.." },
      { label: "E", tier: "stalls", seats: "x.xx.|..x.." },
      { label: "F", tier: "stalls", seats: ".....|....." },
      { label: "G", tier: "stalls", seats: "xxx..|...xx" },
      { label: "H", tier: "balcony", seats: "..x..|x...." },
      { label: "I", tier: "balcony", seats: ".....|.x..x" },
      { label: "J", tier: "balcony", seats: "..x.x|....." },
    ],
  },
  lecture: {
    id: "lecture",
    venue: "Hall 3, Northfield Campus",
    title: "Urban Water Systems",
    when: "Mon 21 Dec, 10:00 AM · Guest lecture",
    focal: "Lectern and screen",
    currency: "INR",
    other: "theatre",
    tiers: [
      { id: "front", label: "Front", price: 400 },
      { id: "middle", label: "Middle", price: 300 },
      { id: "back", label: "Back", price: 200 },
    ],
    rows: [
      { label: "A", tier: "front", seats: "..x|...|x.." },
      { label: "B", tier: "front", seats: "...|.xx|..." },
      { label: "C", tier: "middle", seats: "x..|...|..x" },
      { label: "D", tier: "middle", seats: "...|...|..." },
      { label: "E", tier: "middle", seats: ".xx|...|.x." },
      { label: "F", tier: "middle", seats: "...|x..|..." },
      { label: "G", tier: "back", seats: "xx.|...|.xx" },
      { label: "H", tier: "back", seats: "...|...|x.." },
    ],
  },
};

const MAX_SEATS = 4;

function buildModel(layout) {
  const tiers = Object.fromEntries(layout.tiers.map((tier) => [tier.id, tier]));
  const rows = layout.rows.map((row, rowIndex) => {
    let seatNumber = 0;
    const cells = Array.from(row.seats).map((character, columnIndex) => {
      if (character === "|") return { aisle: true, columnIndex };
      seatNumber += 1;
      return {
        aisle: false,
        n: seatNumber,
        id: `${row.label}${seatNumber}`,
        row: row.label,
        tier: tiers[row.tier],
        taken: character === "x",
        ri: rowIndex,
        ci: columnIndex,
      };
    });
    return { label: row.label, tier: tiers[row.tier], cells };
  });
  return { rows, cols: Math.max(...rows.map((row) => row.cells.length)) };
}

function money(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function SeatButton({ seat, selected, capped, tabIndex, onSelect, onFocus }) {
  const label = `Row ${seat.row}, seat ${seat.n}, ${seat.tier.label}, ${money(seat.tier.price)}${seat.taken ? ", unavailable" : ""}`;
  return (
    <span role="gridcell">
      <button
        type="button"
        className={`seat${capped ? " capped" : ""}`}
        aria-label={label}
        aria-disabled={seat.taken ? "true" : undefined}
        aria-pressed={seat.taken ? undefined : selected}
        aria-describedby="seat-help"
        tabIndex={tabIndex}
        onClick={() => onSelect(seat)}
        onFocus={(event) => onFocus(seat, event.currentTarget)}
        onMouseOver={(event) => onFocus(seat, event.currentTarget)}
        data-row={seat.ri}
        data-col={seat.ci}
      >
        <svg className="ck" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="n">{seat.n}</span>
      </button>
    </span>
  );
}

export default function App() {
  const [dataset, setDataset] = useState("theatre");
  const [mode, setMode] = useState("ready");
  const [status, setStatus] = useState("loading");
  const [model, setModel] = useState(null);
  const [selected, setSelected] = useState([]);
  const [held, setHeld] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState("info");
  const [readout, setReadout] = useState("Hover or focus a seat to see its price.");
  const [focusedSeat, setFocusedSeat] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const [loadingAttempt, setLoadingAttempt] = useState(0);
  const summaryRef = useRef(null);
  const seatRefs = useRef({});
  const currentShow = DATA[dataset];

  const total = useMemo(
    () => selected.reduce((sum, seat) => sum + seat.tier.price, 0),
    [selected]
  );

  useEffect(() => {
    setSelected([]);
    setHeld(false);
    setModel(null);
    setFocusedSeat(null);
    setNotice("");
    setStatus("loading");

    if (mode === "loading") return undefined;

    const timer = window.setTimeout(() => {
      if (mode === "error") {
        setStatus("error");
        return;
      }
      const layout = mode === "empty"
        ? { ...DATA[dataset], rows: [] }
        : DATA[dataset];
      const nextModel = buildModel(layout);
      setModel(nextModel);
      setStatus("ready");
      const firstAvailable = nextModel.rows
        .flatMap((row) => row.cells)
        .find((seat) => !seat.aisle && !seat.taken);
      if (firstAvailable) setFocusedSeat({ r: firstAvailable.ri, c: firstAvailable.ci });
    }, 650);

    return () => window.clearTimeout(timer);
  }, [dataset, mode, loadingAttempt]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), noticeKind === "warn" ? 5000 : 3500);
    return () => window.clearTimeout(timer);
  }, [notice, noticeKind]);

  const announce = (message) => setAnnouncement(message);

  const showSeatReadout = (seat) => {
    const state = seat.taken
      ? "Unavailable"
      : selected.some((item) => item.id === seat.id)
        ? "Selected"
        : "Open";
    setReadout(`Row ${seat.row} · Seat ${seat.n} · ${seat.tier.label} · ${money(seat.tier.price)} · ${state}`);
  };

  const setMessage = (message, kind = "info") => {
    setNotice(message);
    setNoticeKind(kind);
  };

  const toggleSeat = (seat) => {
    if (seat.taken) {
      setMessage(`Row ${seat.row}, seat ${seat.n} is unavailable. Choose an open seat.`);
      return;
    }
    const exists = selected.some((item) => item.id === seat.id);
    if (exists) {
      const next = selected.filter((item) => item.id !== seat.id);
      setSelected(next);
      setHeld(false);
      setMessage("");
      announce(`Removed seat ${seat.id}. ${next.length} of ${MAX_SEATS} seats selected. Total ${money(next.reduce((sum, item) => sum + item.tier.price, 0))}.`);
      return;
    }
    if (selected.length >= MAX_SEATS) {
      setMessage(`You can choose up to ${MAX_SEATS} seats. Remove one to pick another.`, "warn");
      return;
    }
    const next = [...selected, seat].sort((a, b) => a.ri - b.ri || a.n - b.n);
    setSelected(next);
    setHeld(false);
    setMessage("");
    announce(`Selected seat ${seat.id}. ${next.length} of ${MAX_SEATS} seats selected. Total ${money(next.reduce((sum, item) => sum + item.tier.price, 0))}.`);
  };

  const removeSeat = (id) => {
    const next = selected.filter((seat) => seat.id !== id);
    setSelected(next);
    setHeld(false);
    setMessage("");
    announce(`Removed seat ${id}. ${next.length} of ${MAX_SEATS} seats selected.`);
  };

  const clearSelection = () => {
    setSelected([]);
    setHeld(false);
    setMessage("");
    announce("Selection cleared.");
    summaryRef.current?.focus();
  };

  const getSeatPositions = (rowIndex) => {
    if (!model) return [];
    return model.rows[rowIndex].cells
      .map((cell, index) => (!cell.aisle ? index : null))
      .filter((index) => index !== null);
  };

  const focusSeat = (rowIndex, columnIndex) => {
    setFocusedSeat({ r: rowIndex, c: columnIndex });
    seatRefs.current[`${rowIndex}-${columnIndex}`]?.focus();
  };

  const handleSeatKeyDown = (event, seat) => {
    if (!model) return;
    const rowIndex = seat.ri;
    const positions = getSeatPositions(rowIndex);
    const position = positions.indexOf(seat.ci);
    let nextRow = rowIndex;
    let nextColumn = seat.ci;

    switch (event.key) {
      case "ArrowRight":
        nextColumn = positions[Math.min(position + 1, positions.length - 1)];
        break;
      case "ArrowLeft":
        nextColumn = positions[Math.max(position - 1, 0)];
        break;
      case "ArrowDown":
      case "ArrowUp": {
        nextRow = event.key === "ArrowDown"
          ? Math.min(rowIndex + 1, model.rows.length - 1)
          : Math.max(rowIndex - 1, 0);
        const targetPositions = getSeatPositions(nextRow);
        nextColumn = targetPositions.reduce((closest, candidate) =>
          Math.abs(candidate - seat.ci) < Math.abs(closest - seat.ci) ? candidate : closest
        , targetPositions[0]);
        break;
      }
      case "Home":
        if (event.ctrlKey) nextRow = 0;
        nextColumn = getSeatPositions(nextRow)[0];
        break;
      case "End": {
        if (event.ctrlKey) nextRow = model.rows.length - 1;
        const targetPositions = getSeatPositions(nextRow);
        nextColumn = targetPositions[targetPositions.length - 1];
        break;
      }
      default:
        return;
    }
    event.preventDefault();
    focusSeat(nextRow, nextColumn);
  };

  const changeDataset = (value) => {
    setDataset(value);
    setMode("ready");
  };

  const retry = () => {
    setMode("ready");
    setLoadingAttempt((value) => value + 1);
  };

  const swapDataset = () => changeDataset(currentShow.other);

  const handleHold = () => {
    if (!selected.length) return;
    setHeld(true);
    announce(`Seats held: ${selected.map((seat) => seat.id).join(", ")}. Demo only; nothing is booked or charged.`);
  };

  const renderLegend = () => (
    <ul className="legend" aria-label="Seat key">
      <li><span className="sw" aria-hidden="true" />Open</li>
      <li><span className="sw sw-sel" aria-hidden="true"><span>✓</span></span>Selected</li>
      <li><span className="sw sw-un" aria-hidden="true" />Unavailable</li>
    </ul>
  );

  const renderSeatMap = () => {
    if (status === "loading") {
      return (
        <div className="sk-wrap" aria-label="Loading seat map" aria-live="polite">
          <div className="stage sk" aria-hidden="true">Stage</div>
          {Array.from({ length: 8 }, (_, row) => (
            <div className="row sk-row" style={{ "--cols": 11 }} key={row}>
              <span />
              {Array.from({ length: 11 }, (_, col) => <i className="sk-seat" key={col} />)}
              <span />
            </div>
          ))}
          <p className="sk-msg">Loading the seat map…</p>
        </div>
      );
    }

    if (status === "error") {
      return (
        <div className="state" role="alert">
          <h3>We couldn't load the seat map</h3>
          <p>The seating plan didn't arrive and no seats were held. Check your connection and try again.</p>
          <button type="button" className="btn primary" onClick={retry}>Try again</button>
        </div>
      );
    }

    if (!model?.rows.length) {
      return (
        <div className="state">
          <h3>No seats on sale yet</h3>
          <p>There are no seats to choose for {currentShow.title} right now. Check back closer to the date, or look at another show.</p>
          <button type="button" className="btn" onClick={swapDataset}>See {DATA[currentShow.other].title}</button>
        </div>
      );
    }

    return (
      <>
        <div className="stage" aria-hidden="true">{currentShow.focal}</div>
        {renderLegend()}
        <div className="grid" role="grid" aria-label="Seat map. Use arrow keys to move between seats." aria-describedby="seat-help">
          {model.rows.map((row, rowIndex) => (
            <div key={row.label}>
              {(rowIndex === 0 || model.rows[rowIndex - 1].tier.id !== row.tier.id) && (
                <div className="tier-cap"><span>{row.tier.label} · {money(row.tier.price)} each</span></div>
              )}
              <div className="row" role="row" aria-label={`Row ${row.label}`} style={{ "--cols": model.cols }}>
                <span className="lab" aria-hidden="true">{row.label}</span>
                {row.cells.map((seat, columnIndex) => seat.aisle ? (
                  <span className="aisle" aria-hidden="true" key={`aisle-${columnIndex}`} />
                ) : (
                  <SeatButton
                    key={seat.id}
                    seat={seat}
                    selected={selected.some((item) => item.id === seat.id)}
                    capped={selected.length >= MAX_SEATS && !selected.some((item) => item.id === seat.id) && !seat.taken}
                    tabIndex={focusedSeat?.r === rowIndex && focusedSeat?.c === columnIndex ? 0 : -1}
                    onSelect={toggleSeat}
                    onFocus={(focused) => {
                      setFocusedSeat({ r: focused.ri, c: focused.ci });
                      showSeatReadout(focused);
                    }}
                  />
                ))}
                <span className="lab" aria-hidden="true">{row.label}</span>
              </div>
            </div>
          ))}
        </div>
        <p className="readout" id="seat-help">{readout}</p>
        <p className={`notice${notice ? ` on ${noticeKind}` : ""}`} role="status">{notice}</p>
      </>
    );
  };

  return (
    <main className="page">
      <header className="top">
        <p className="eyebrow">{currentShow.venue}</p>
        <h1>{currentShow.title}</h1>
        <p className="when">{currentShow.when}</p>
      </header>

      <section className="demo" aria-labelledby="demoH">
        <h2 id="demoH">Demo controls</h2>
        <fieldset>
          <legend>Show</legend>
          <div className="seg">
            <label><input type="radio" name="ds" value="theatre" checked={dataset === "theatre"} onChange={() => changeDataset("theatre")} /><span>Theatre play</span></label>
            <label><input type="radio" name="ds" value="lecture" checked={dataset === "lecture"} onChange={() => changeDataset("lecture")} /><span>Lecture hall</span></label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Seat map state</legend>
          <div className="seg">
            {[
              ["ready", "Loads normally"],
              ["loading", "Stay loading"],
              ["empty", "Empty"],
              ["error", "Error"],
            ].map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <div className="layout">
        <section className="card map" aria-labelledby="mapH" aria-busy={status === "loading"}>
          <div className="map-head">
            <h2 id="mapH">Choose your seats</h2>
            <p>Up to {MAX_SEATS} seats per booking</p>
          </div>
          {renderSeatMap()}
        </section>

        <aside className="card summary" id="summary" ref={summaryRef} tabIndex="-1" aria-label="Your selection">
          <h2>Your seats</h2>
          <div className="count">
            <span><strong>{selected.length}</strong> of {MAX_SEATS} seats</span>
            <span className="pips" aria-hidden="true">
              {Array.from({ length: MAX_SEATS }, (_, index) => <i className={index < selected.length ? "on" : ""} key={index} />)}
            </span>
          </div>

          {selected.length === 0 ? (
            <p className="hint">
              {status === "ready" && model?.rows.length
                ? `No seats chosen yet. Select up to ${MAX_SEATS} on the map.`
                : "Seats will appear here once the map has loaded."}
            </p>
          ) : (
            <ul className="picked">
              {selected.map((seat) => (
                <li key={seat.id}>
                  <span className="pid">{seat.id}</span>
                  <span className="pdesc">Row {seat.row}, seat {seat.n} · {seat.tier.label}</span>
                  <span className="pp">{money(seat.tier.price)}</span>
                  <button type="button" className="x" onClick={() => removeSeat(seat.id)} aria-label={`Remove seat ${seat.id}`}>
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="total"><span>Total</span><strong>{money(total)}</strong></div>
          <div className="actions">
            <button type="button" className="btn primary" disabled={!selected.length} onClick={handleHold}>
              {selected.length ? `Hold ${plural(selected.length, "seat")}` : "Hold seats"}
            </button>
            <button type="button" className="btn" disabled={!selected.length} onClick={clearSelection}>Clear</button>
          </div>
          {held && selected.length > 0 && (
            <p className="held">Held: {selected.map((seat) => seat.id).join(", ")}. This is a demo, so nothing is booked or charged.</p>
          )}
        </aside>
      </div>

      <div className="mini" role="group" aria-label="Selection summary">
        <span><strong>{plural(selected.length, "seat")}</strong> · <strong>{money(total)}</strong></span>
        <button type="button" className="btn primary" disabled={!selected.length} onClick={() => {
          summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          summaryRef.current?.focus({ preventScroll: true });
        }}>Review</button>
      </div>
      <p className="sr" aria-live="polite" aria-atomic="true">{announcement}</p>
    </main>
  );
}
