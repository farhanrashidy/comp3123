# 101512659_comp3123_labtest2 — Weather App

COMP 3123 – Full Stack Development I, Lab Test 2. A React app that shows current weather and a 5-day forecast for any city.

**Live app:** https://comp3123-ydsf.vercel.app

**API used:** OpenWeatherMap — GET /data/2.5/weather and GET /data/2.5/forecast.

## Features
- City search 
- °C / °F toggle
- Temperature, condition, icon, feels like, min/max, humidity, wind, pressure, visibility, cloud cover, sunrise/sunset
- 5-day forecast, weather-based background themes, loading and error states

## React concepts
- useState
- useEffect 
- useMemo 
- props across components 
- RxJS observables 
- axios.

## Setup
- npx create-react-app 101512659_comp3123_labtest2
- Create a .env file with API_KEY
- npm install axios rxjs
- npm start

## Screenshots

### Home view (Toronto)
![Home view](screenshots/home.png)
Shows the current weather, 5-day forecast and details for the default city.
### Search result
![Search result](screenshots/search.png)
Searching another city updates the data and the background theme.

### Fahrenheit toggle
![Fahrenheit](screenshots/fahrenheit.png)
The °C/°F button switches all temperatures.

### Error handling
![Error state](screenshots/error.png)
An invalid city name shows an error message.

### Live App (Vercel)
![Live app](screenshots/live_app.png)
App run on Vercel

### Postman: current weather
![Postman current](screenshots/postman_current.png)

### Postman: forecast
![Postman forecast](screenshots/postman_forecast.png)