import { useEffect, useMemo, useState } from "react";
import { Subject, from, EMPTY } from "rxjs";
import { switchMap, tap, map, filter, catchError } from "rxjs/operators";
import { getCurrent, getForecast, toDaily } from "./api";
import { SearchBar, CurrentCard, Details, Forecast } from "./components";

const themeOf = (w) => {
  const night = w.icon.endsWith("n");
  const base = { Clear: "clear", Clouds: "clouds", Rain: "rain", Drizzle: "rain", Thunderstorm: "storm", Snow: "snow" }[w.main] || "mist";
  return night && base === "clear" ? "night" : base;
};

export default function App() {
  const [state, setState] = useState({ cur: null, fc: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState("C");
  const search$ = useMemo(() => new Subject(), []); // RxJS observable of search requests

  useEffect(() => {
    const sub = search$
      .pipe(
        map((s) => s.trim()),
        filter(Boolean),
        tap(() => { setLoading(true); setError(""); }),
        switchMap((city) =>
          from(Promise.all([getCurrent(city), getForecast(city)])).pipe(
            catchError((err) => {
              setError(err.response?.status === 404 ? `Couldn't find "${city}". Check the spelling.` :
                err.response?.status === 401 ? "API key rejected. Check REACT_APP_OWM_API_KEY (new keys can take a while to activate)." :
                "Couldn't load weather. Try again.");
              setLoading(false);
              return EMPTY;
            })
          )
        )
      )
      .subscribe(([cur, fc]) => { setState({ cur, fc }); setLoading(false); });
    search$.next("Toronto"); // fetch on load
    return () => sub.unsubscribe();
  }, [search$]);

  const { cur, fc } = state;
  const theme = cur ? themeOf(cur.weather[0]) : "clouds";

  return (
    <main data-theme={theme}>
      <h1>Weather App</h1>
      <SearchBar onSearch={(c) => search$.next(c)} unit={unit} onUnit={setUnit} />
      {error && <p className="error" role="alert">{error}</p>}
      {loading && <p className="muted center">Loading…</p>}
      {cur && !loading && (
        <div className="grid">
          <CurrentCard data={cur} unit={unit} />
          <div className="side">
            <Forecast days={toDaily(fc)} unit={unit} />
            <Details data={cur} unit={unit} />
          </div>
        </div>
      )}
    </main>
  );
}