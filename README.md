# Live Weather Dashboard (Fetch API)

A responsive, accessible weather dashboard built with HTML, CSS, and vanilla JavaScript (`fetch` + `async/await`). It connects to the free **Open-Meteo Geocoding & Forecast APIs** (no API key required) to display current conditions, SVG weather icons, and a 5-day forecast with `localStorage` persistence.

## Features

- **Live City Search**: Resolves city names to coordinates using Open-Meteo's Geocoding API and fetches real-time temperature, apparent temperature, humidity, wind speed, and a 5-day high/low forecast.
- **WMO Weather Mapping & SVG Icons**: Maps Open-Meteo WMO weather codes to clean emoji-free condition labels (`Clear`, `Partly Cloudy`, `Rain`, `Thunderstorm`, etc.) and crisp inline SVG icons.
- **Safe Dynamic Rendering**: Builds all DOM nodes with `document.createElement` and `.textContent` (never injecting API or user strings via `innerHTML`).
- **Debounced Input Validation**: Validates input smoothly with a 300ms debounce without spamming the free API on every keystroke.
- **Last City Persistence**: Saves the most recently viewed city in `localStorage` and automatically loads it on return visits.
- **Responsive Layout**: Adapts cleanly from a 5-column forecast grid on desktop to 3 columns on tablet (`<= 900px`) and stacked horizontal rows on mobile (`<= 600px` / `360px`).

## How Errors Are Handled

1. **Empty Input Validation**: Submitting an empty or whitespace-only search prevents any network request, shows an inline error banner (`"Please type a city name before searching."`), and returns focus to the input.
2. **Duplicate Request Protection**: While a request is active, the Search button is disabled (`aria-busy="true"`) and displays `"Loading..."` to prevent race conditions and extra API calls.
3. **HTTP / Service Failures**: Both `findCity()` and `getWeather()` check `response.ok` before parsing JSON and throw descriptive errors if the API returns an error status.
4. **City Not Found**: If Open-Meteo Geocoding returns no `results`, `findCity()` throws `"City not found. Try checking the spelling or another city."`.
5. **Network Failures**: Network-level rejections (`TypeError` from `fetch`) are caught and translated into a user-friendly message (`"Network problem: unable to reach the weather service. Check your connection and try again."`), while hiding stale weather cards so outdated data isn't shown alongside an error.

## Project Structure

```text
live-weather-dashboard/
├── index.html      # Search form, status region, and empty weather/forecast containers
├── styles.css      # Responsive grid, WCAG AA contrast tokens, and status banners
├── script.js       # Open-Meteo fetch/async-await logic, WMO icon mapping, localStorage
├── .gitignore      # Standard OS and editor ignores
└── README.md       # Project documentation and error-handling summary
```

## Run Locally & Deploy

1. Open [index.html](index.html) using VS Code **Live Server** or run:
   ```bash
   python -m http.server 8000
   ```
2. Visit `http://localhost:8000`.
3. To publish on **GitHub Pages**, push to a public repository and select **Settings → Pages → Deploy from a branch (`main`, `/ (root)`)**.
