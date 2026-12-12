# Harbour Lane Seat Picker — React

A React + JavaScript + CSS conversion of the supplied HTML seat-picker project.

## Run locally

1. Install Node.js (if it is not already installed).
2. Open this folder in VS Code.
3. Open the terminal in this folder.
4. Run:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite (usually http://localhost:5173).

## Build for production

```bash
npm run build
```

## Main React concepts used

- `useState`: selected seats, dataset, loading/error/empty states, notices.
- `useEffect`: simulates loading the selected seat layout.
- `useMemo`: calculates the running ticket total.
- Components: `App` and reusable `SeatButton`.
- `.map()`: renders rows, seats, legends and selected-seat summaries.

## Notes

- This is a frontend demo. The Hold button does not reserve seats on a server or process payment.
- The data is mock data in `src/App.jsx`.
- Maximum selection is four seats.
- Two layouts are included: theatre and lecture hall.
