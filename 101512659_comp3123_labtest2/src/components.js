import { useState } from "react";
import { iconUrl } from "./api";

export const fmtTemp = (temperatureCelsius, unit) => {
  const temperature =
    unit === "C"
      ? temperatureCelsius
      : (temperatureCelsius * 9) / 5 + 32;

  return `${Math.round(temperature)}°${unit}`;
};

const formatClockTime = (timestamp, timezoneOffset) =>
  new Date((timestamp + timezoneOffset) * 1000).toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  });

export function SearchBar({ onSearch, unit, onUnit }) {
  const [text, setText] = useState("");

  const submit = (event) => {
    event.preventDefault();
    onSearch(text);
  };

  return (
    <div className="bar">
      <form onSubmit={submit} className="search">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search a city…"
          aria-label="City"
        />
        <button type="submit">Search</button>
      </form>
      <button
        className="unit"
        onClick={() => onUnit(unit === "C" ? "F" : "C")}
        aria-label="Toggle unit"
      >
        °{unit}
      </button>
    </div>
  );
}

export function CurrentCard({ data, unit }) {
  const weather = data.weather[0];
  const localDate = new Date((data.dt + data.timezone) * 1000);

  return (
    <section className="current">
      <div>
        <p className="day">
          {localDate.toLocaleDateString("en-US", {
            weekday: "long",
            timeZone: "UTC",
          })}
        </p>
        <p className="muted">
          {localDate.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          })}
        </p>
        <p className="muted">
          📍 {data.name}, {data.sys.country}
        </p>
      </div>
      <img
        src={iconUrl(weather.icon, "4x")}
        alt={weather.description}
        className="big-icon"
      />
      <div>
        <p className="temp">{fmtTemp(data.main.temp, unit)}</p>
        <p className="cond">{weather.description}</p>
      </div>
    </section>
  );
}

export function Details({ data, unit }) {
  const main = data.main;
  const rows = [
    ["Feels like", fmtTemp(main.feels_like, unit)],
    [
      "Min / Max",
      `${fmtTemp(main.temp_min, unit)} / ${fmtTemp(main.temp_max, unit)}`,
    ],
    ["Humidity", `${main.humidity} %`],
    ["Wind", `${Math.round(data.wind.speed * 3.6)} km/h`],
    ["Pressure", `${main.pressure} hPa`],
    ["Visibility", `${(data.visibility / 1000).toFixed(1)} km`],
    ["Cloud cover", `${data.clouds.all} %`],
    ["Sunrise", formatClockTime(data.sys.sunrise, data.timezone)],
    ["Sunset", formatClockTime(data.sys.sunset, data.timezone)],
  ];

  return (
    <dl className="details">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Forecast({ days, unit }) {
  return (
    <ul className="forecast">
      {days.map((day, index) => {
        const label =
          index === 0
            ? "Today"
            : day.date.toLocaleDateString("en-US", {
                weekday: "short",
                timeZone: "UTC",
              });

        return (
          <li key={day.key}>
            <span>{label}</span>
            <img src={iconUrl(day.pick.icon)} alt={day.pick.description} />
            <b>{fmtTemp(day.max, unit)}</b>
            <small>{fmtTemp(day.min, unit)}</small>
          </li>
        );
      })}
    </ul>
  );
}
