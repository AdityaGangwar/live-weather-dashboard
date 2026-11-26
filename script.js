(function () {
  "use strict";

  // Keep API endpoints in one place for easy maintenance
  var API_CONFIG = {
    geocodingBase: "https://geocoding-api.open-meteo.com/v1/search",
    forecastBase: "https://api.open-meteo.com/v1/forecast"
  };

  var STORAGE_KEY = "skycast_last_city";

  // WMO Weather interpretation codes mapped to emoji-free labels and icon categories
  var WEATHER_CODE_MAP = {
    0: { label: "Clear", icon: "sun" },
    1: { label: "Mainly Clear", icon: "sun" },
    2: { label: "Partly Cloudy", icon: "partly-cloudy" },
    3: { label: "Overcast", icon: "cloud" },
    45: { label: "Fog", icon: "fog" },
    48: { label: "Rime Fog", icon: "fog" },
    51: { label: "Light Drizzle", icon: "rain" },
    53: { label: "Drizzle", icon: "rain" },
    55: { label: "Dense Drizzle", icon: "rain" },
    56: { label: "Freezing Drizzle", icon: "snow" },
    57: { label: "Heavy Freezing Drizzle", icon: "snow" },
    61: { label: "Light Rain", icon: "rain" },
    63: { label: "Rain", icon: "rain" },
    65: { label: "Heavy Rain", icon: "rain" },
    66: { label: "Freezing Rain", icon: "snow" },
    67: { label: "Heavy Freezing Rain", icon: "snow" },
    71: { label: "Light Snow", icon: "snow" },
    73: { label: "Snow", icon: "snow" },
    75: { label: "Heavy Snow", icon: "snow" },
    77: { label: "Snow Grains", icon: "snow" },
    80: { label: "Light Showers", icon: "rain" },
    81: { label: "Showers", icon: "rain" },
    82: { label: "Heavy Showers", icon: "rain" },
    85: { label: "Snow Showers", icon: "snow" },
    86: { label: "Heavy Snow Showers", icon: "snow" },
    95: { label: "Thunderstorm", icon: "storm" },
    96: { label: "Thunderstorm with Hail", icon: "storm" },
    99: { label: "Severe Thunderstorm", icon: "storm" }
  };

  var formEl = document.getElementById("search-form");
  var cityInput = document.getElementById("city-input");
  var searchBtn = document.getElementById("search-btn");
  var statusEl = document.getElementById("status");
  var currentSection = document.getElementById("current-weather");
  var forecastSection = document.getElementById("forecast-section");
  var forecastGrid = document.getElementById("forecast-grid");
  var chipButtons = document.querySelectorAll(".chip-btn");

  var isLoading = false;
  var validationTimer = null;

  function getWeatherMeta(code) {
    return WEATHER_CODE_MAP[code] || { label: "Cloudy", icon: "cloud" };
  }

  function setStatus(message, type) {
    statusEl.textContent = message;
    statusEl.className = "status-message";
    if (type) {
      statusEl.classList.add("is-" + type);
    }
  }

  function setLoadingState(loading) {
    isLoading = loading;
    searchBtn.disabled = loading;
    searchBtn.setAttribute("aria-busy", String(loading));
    searchBtn.textContent = loading ? "Loading..." : "Search";
  }

  // Create crisp inline SVG icons via DOM APIs (no innerHTML with external data)
  function createWeatherIcon(iconType, className) {
    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 48 48");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", className);

    function addEl(tag, attrs) {
      var el = document.createElementNS(svgNS, tag);
      Object.keys(attrs).forEach(function (key) {
        el.setAttribute(key, attrs[key]);
      });
      svg.appendChild(el);
    }

    if (iconType === "sun") {
      addEl("circle", { cx: "24", cy: "24", r: "9", fill: "#f59e0b" });
      [
        ["24", "5", "24", "10"],
        ["24", "38", "24", "43"],
        ["5", "24", "10", "24"],
        ["38", "24", "43", "24"],
        ["10.6", "10.6", "14.1", "14.1"],
        ["33.9", "33.9", "37.4", "37.4"],
        ["37.4", "10.6", "33.9", "14.1"],
        ["14.1", "33.9", "10.6", "37.4"]
      ].forEach(function (coords) {
        addEl("line", {
          x1: coords[0],
          y1: coords[1],
          x2: coords[2],
          y2: coords[3],
          stroke: "#f59e0b",
          "stroke-width": "3",
          "stroke-linecap": "round"
        });
      });
    } else if (iconType === "partly-cloudy") {
      addEl("circle", { cx: "18", cy: "18", r: "7", fill: "#f59e0b" });
      addEl("path", {
        d: "M16 35h19a7 7 0 0 0 .5-14 9.5 9.5 0 0 0-18.3-2.1A7.5 7.5 0 0 0 16 35Z",
        fill: "#94a3b8"
      });
    } else if (iconType === "fog") {
      addEl("path", {
        d: "M13 26h22a6 6 0 0 0 .4-12 8.5 8.5 0 0 0-16.4-1.8A6.5 6.5 0 0 0 13 26Z",
        fill: "#94a3b8"
      });
      ["31", "36"].forEach(function (y) {
        addEl("line", {
          x1: "10",
          y1: y,
          x2: "38",
          y2: y,
          stroke: "#64748b",
          "stroke-width": "3",
          "stroke-linecap": "round"
        });
      });
    } else if (iconType === "rain") {
      addEl("path", {
        d: "M13 27h22a6 6 0 0 0 .4-12 8.5 8.5 0 0 0-16.4-1.8A6.5 6.5 0 0 0 13 27Z",
        fill: "#64748b"
      });
      [
        ["17", "32", "15", "39"],
        ["24", "32", "22", "39"],
        ["31", "32", "29", "39"]
      ].forEach(function (line) {
        addEl("line", {
          x1: line[0],
          y1: line[1],
          x2: line[2],
          y2: line[3],
          stroke: "#0284c7",
          "stroke-width": "3",
          "stroke-linecap": "round"
        });
      });
    } else if (iconType === "snow") {
      addEl("path", {
        d: "M13 27h22a6 6 0 0 0 .4-12 8.5 8.5 0 0 0-16.4-1.8A6.5 6.5 0 0 0 13 27Z",
        fill: "#94a3b8"
      });
      ["17", "24", "31"].forEach(function (cx) {
        addEl("circle", { cx: cx, cy: "35", r: "2.4", fill: "#38bdf8" });
      });
    } else if (iconType === "storm") {
      addEl("path", {
        d: "M13 26h22a6 6 0 0 0 .4-12 8.5 8.5 0 0 0-16.4-1.8A6.5 6.5 0 0 0 13 26Z",
        fill: "#475569"
      });
      addEl("polygon", {
        points: "25,27 19,35 24,35 21,43 30,33 25,33",
        fill: "#f59e0b"
      });
    } else {
      // Default cloud
      addEl("path", {
        d: "M13 33h22a6.5 6.5 0 0 0 .5-13 9 9 0 0 0-17.4-2A7 7 0 0 0 13 33Z",
        fill: "#94a3b8"
      });
    }

    return svg;
  }

  async function findCity(name) {
    var url =
      API_CONFIG.geocodingBase +
      "?count=1&language=en&format=json&name=" +
      encodeURIComponent(name);

    var response = await fetch(url);
    if (!response.ok) {
      throw new Error("The location search service is currently unavailable.");
    }

    var data = await response.json();
    if (!data.results || !data.results.length) {
      throw new Error("City not found. Try checking the spelling or another city.");
    }

    var city = data.results[0];
    return {
      name: city.name,
      admin1: city.admin1 || "",
      country: city.country || "",
      lat: city.latitude,
      lon: city.longitude
    };
  }

  async function getWeather(lat, lon) {
    var url =
      API_CONFIG.forecastBase +
      "?latitude=" +
      encodeURIComponent(lat) +
      "&longitude=" +
      encodeURIComponent(lon) +
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
      "&forecast_days=5&timezone=auto";

    var response = await fetch(url);
    if (!response.ok) {
      throw new Error("Could not load forecast data. Please try again shortly.");
    }

    return response.json();
  }

  function renderCurrentWeather(city, weather) {
    var current = weather.current;
    var meta = getWeatherMeta(current.weather_code);

    currentSection.replaceChildren();

    var topRow = document.createElement("div");
    topRow.className = "current-top";

    var locationWrap = document.createElement("div");
    var titleEl = document.createElement("h2");
    titleEl.className = "location-title";
    titleEl.textContent = city.name + (city.country ? ", " + city.country : "");

    var metaEl = document.createElement("p");
    metaEl.className = "location-meta";
    var regionText = city.admin1 ? city.admin1 + " • " : "";
    var todayFormatted = new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric"
    });
    metaEl.textContent = regionText + todayFormatted;

    locationWrap.appendChild(titleEl);
    locationWrap.appendChild(metaEl);

    var conditionWrap = document.createElement("div");
    conditionWrap.className = "current-condition-wrap";

    var iconEl = createWeatherIcon(meta.icon, "weather-icon-lg");

    var tempBlock = document.createElement("div");
    var tempEl = document.createElement("p");
    tempEl.className = "current-temp";
    tempEl.textContent = Math.round(current.temperature_2m) + "°C";

    var labelEl = document.createElement("p");
    labelEl.className = "current-label";
    labelEl.textContent = meta.label;

    tempBlock.appendChild(tempEl);
    tempBlock.appendChild(labelEl);

    conditionWrap.appendChild(iconEl);
    conditionWrap.appendChild(tempBlock);

    topRow.appendChild(locationWrap);
    topRow.appendChild(conditionWrap);

    var metricsGrid = document.createElement("div");
    metricsGrid.className = "current-metrics";

    var metrics = [
      {
        label: "Feels Like",
        value: Math.round(current.apparent_temperature) + "°C"
      },
      {
        label: "Humidity",
        value: Math.round(current.relative_humidity_2m) + "%"
      },
      {
        label: "Wind Speed",
        value: Math.round(current.wind_speed_10m) + " km/h"
      }
    ];

    metrics.forEach(function (item) {
      var box = document.createElement("div");
      box.className = "metric-item";

      var mLabel = document.createElement("span");
      mLabel.className = "metric-label";
      mLabel.textContent = item.label;

      var mValue = document.createElement("span");
      mValue.className = "metric-value";
      mValue.textContent = item.value;

      box.appendChild(mLabel);
      box.appendChild(mValue);
      metricsGrid.appendChild(box);
    });

    currentSection.appendChild(topRow);
    currentSection.appendChild(metricsGrid);
    currentSection.hidden = false;
  }

  function renderForecast(weather) {
    var daily = weather.daily;
    forecastGrid.replaceChildren();

    daily.time.forEach(function (dateStr, index) {
      var card = document.createElement("article");
      card.className = "forecast-card";

      // Parse YYYY-MM-DD in local time to avoid UTC off-by-one shifts
      var parts = dateStr.split("-");
      var localDate = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
      );

      var dayEl = document.createElement("h3");
      dayEl.className = "forecast-day";
      dayEl.textContent = localDate.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric"
      });

      var meta = getWeatherMeta(daily.weather_code[index]);
      var iconEl = createWeatherIcon(meta.icon, "weather-icon-sm");

      var condEl = document.createElement("p");
      condEl.className = "forecast-condition";
      condEl.textContent = meta.label;

      var tempsEl = document.createElement("p");
      tempsEl.className = "forecast-temps";

      var highEl = document.createElement("span");
      highEl.className = "temp-high";
      highEl.textContent = Math.round(daily.temperature_2m_max[index]) + "°";

      var lowEl = document.createElement("span");
      lowEl.className = "temp-low";
      lowEl.textContent = Math.round(daily.temperature_2m_min[index]) + "°";

      tempsEl.appendChild(highEl);
      tempsEl.appendChild(lowEl);

      card.appendChild(dayEl);
      card.appendChild(iconEl);
      card.appendChild(condEl);
      card.appendChild(tempsEl);

      forecastGrid.appendChild(card);
    });

    forecastSection.hidden = false;
  }

  function formatFriendlyError(err) {
    if (err instanceof TypeError) {
      return "Network problem: unable to reach the weather service. Check your connection and try again.";
    }
    return err.message || "Something went wrong while fetching the forecast.";
  }

  async function loadCityWeather(rawName) {
    var name = rawName.trim();
    if (!name) {
      setStatus("Please type a city name before searching.", "error");
      cityInput.focus();
      return;
    }

    if (isLoading) {
      return;
    }

    setLoadingState(true);
    setStatus("Loading weather for " + name + "...", "loading");

    try {
      var city = await findCity(name);
      var weather = await getWeather(city.lat, city.lon);

      renderCurrentWeather(city, weather);
      renderForecast(weather);

      try {
        localStorage.setItem(STORAGE_KEY, city.name);
      } catch (_storageErr) {
        // Ignore storage errors in restricted browsing modes
      }

      setStatus("", "");
    } catch (err) {
      currentSection.hidden = true;
      forecastSection.hidden = true;
      setStatus(formatFriendlyError(err), "error");
    } finally {
      setLoadingState(false);
    }
  }

  // Debounced input validation without firing API requests on every key press
  cityInput.addEventListener("input", function () {
    clearTimeout(validationTimer);
    validationTimer = setTimeout(function () {
      var trimmed = cityInput.value.trim();
      if (trimmed.length === 1) {
        setStatus("Keep typing at least 2 characters for best results.", "info");
      } else if (statusEl.classList.contains("is-info") || statusEl.classList.contains("is-error")) {
        setStatus("", "");
      }
    }, 300);
  });

  formEl.addEventListener("submit", function (event) {
    event.preventDefault();
    clearTimeout(validationTimer);
    loadCityWeather(cityInput.value);
  });

  chipButtons.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var chosenCity = chip.dataset.city || "";
      cityInput.value = chosenCity;
      loadCityWeather(chosenCity);
    });
  });

  // Restore last searched city from localStorage on initial load
  try {
    var savedCity = localStorage.getItem(STORAGE_KEY);
    if (savedCity && savedCity.trim()) {
      cityInput.value = savedCity;
      loadCityWeather(savedCity);
    }
  } catch (_storageErr) {
    // Ignore storage access errors
  }
})();
