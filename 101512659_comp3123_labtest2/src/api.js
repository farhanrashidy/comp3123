import axios from "axios";

const http = axios.create({
  baseURL: "https://api.openweathermap.org/data/2.5",
  params: { appid: process.env.REACT_APP_OWM_API_KEY, units: "metric" },
});

export const getCurrent = (q) => http.get("/weather", { params: { q } }).then((r) => r.data);
export const getForecast = (q) => http.get("/forecast", { params: { q } }).then((r) => r.data);

export const iconUrl = (code, size = "2x") => `https://openweathermap.org/img/wn/${code}@${size}.png`;

export function toDaily(fc) {
  const days = {};
  fc.list.forEach((e) => {
    const d = new Date((e.dt + fc.city.timezone) * 1000);

    const key = d.toISOString().slice(0, 10);
    
    const hour = d.getUTCHours();
    
    const day = (days[key] ||= { key, date: d, min: Infinity, max: -Infinity, pick: null, gap: 99 });
    
    day.min = Math.min(day.min, e.main.temp_min);
    
    day.max = Math.max(day.max, e.main.temp_max);
    
    if (Math.abs(hour - 12) < day.gap) { day.gap = Math.abs(hour - 12); day.pick = e.weather[0]; }
  });
  return Object.values(days).slice(0, 5);
}