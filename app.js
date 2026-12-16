const API = {
  geocoding: "https://geocoding-api.open-meteo.com/v1/search",
  forecast: "https://api.open-meteo.com/v1/forecast",
};

const elements = {
  form: document.querySelector("#search-form"),
  input: document.querySelector("#city-input"),
  button: document.querySelector("#search-button"),
  status: document.querySelector("#status-message"),
  content: document.querySelector("#weather-content"),
  location: document.querySelector("#location-name"),
  country: document.querySelector("#location-country"),
  date: document.querySelector("#current-date"),
  temperature: document.querySelector("#current-temperature"),
  icon: document.querySelector("#current-icon"),
  condition: document.querySelector("#current-condition"),
  feelsLike: document.querySelector("#feels-like"),
  humidity: document.querySelector("#humidity-value"),
  wind: document.querySelector("#wind-value"),
  precipitation: document.querySelector("#precipitation-value"),
  forecast: document.querySelector("#forecast-grid"),
};

const weatherDescriptions = {
  0: { label: "Clear sky", icon: "☀️" },
  1: { label: "Mostly clear", icon: "🌤️" },
  2: { label: "Partly cloudy", icon: "⛅" },
  3: { label: "Overcast", icon: "☁️" },
  45: { label: "Foggy", icon: "🌫️" },
  48: { label: "Rime fog", icon: "🌫️" },
  51: { label: "Light drizzle", icon: "🌦️" },
  53: { label: "Drizzle", icon: "🌦️" },
  55: { label: "Heavy drizzle", icon: "🌧️" },
  56: { label: "Freezing drizzle", icon: "🌧️" },
  57: { label: "Freezing drizzle", icon: "🌧️" },
  61: { label: "Light rain", icon: "🌦️" },
  63: { label: "Rain", icon: "🌧️" },
  65: { label: "Heavy rain", icon: "🌧️" },
  66: { label: "Freezing rain", icon: "🌧️" },
  67: { label: "Heavy freezing rain", icon: "🌧️" },
  71: { label: "Light snow", icon: "🌨️" },
  73: { label: "Snow", icon: "🌨️" },
  75: { label: "Heavy snow", icon: "❄️" },
  77: { label: "Snow grains", icon: "🌨️" },
  80: { label: "Light showers", icon: "🌦️" },
  81: { label: "Showers", icon: "🌧️" },
  82: { label: "Heavy showers", icon: "🌧️" },
  85: { label: "Snow showers", icon: "🌨️" },
  86: { label: "Heavy snow showers", icon: "❄️" },
  95: { label: "Thunderstorm", icon: "⛈️" },
  96: { label: "Thunderstorm, hail", icon: "⛈️" },
  99: { label: "Thunderstorm, hail", icon: "⛈️" },
};

function describeWeather(code) {
  return weatherDescriptions[code] || { label: "Conditions unavailable", icon: "🌡️" };
}

function setStatus(message, isError) {
  elements.status.textContent = message;
  elements.status.classList.toggle("error", Boolean(isError));
  elements.status.hidden = !message;
}

async function findCity(cityName) {
  const url = new URL(API.geocoding);
  url.search = new URLSearchParams({
    name: cityName,
    count: "1",
    language: "en",
    format: "json",
  });

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("We couldn't search for that city right now. Please try again.");
  }

  const data = await response.json();
  if (!Array.isArray(data.results) || data.results.length === 0) {
    throw new Error(`We couldn't find “${cityName}”. Check the spelling or try a nearby city.`);
  }

  return data.results[0];
}

async function getWeather(city) {
  const url = new URL(API.forecast);
  url.search = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    precipitation_unit: "mm",
    timezone: "auto",
    forecast_days: "5",
  });

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Weather data is temporarily unavailable. Please try again.");
  }

  const data = await response.json();
  if (!data.current || !data.daily || !Array.isArray(data.daily.time)) {
    throw new Error("The weather service returned incomplete data. Please try again.");
  }

  return data;
}

function formatNumber(value, maximumFractionDigits) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits }).format(value);
}

function formatDate(dateString, options) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString(undefined, options);
}

function renderForecast(daily) {
  const fragment = document.createDocumentFragment();

  daily.time.forEach((date, index) => {
    const weather = describeWeather(daily.weather_code[index]);
    const card = document.createElement("article");
    card.className = "forecast-day";

    const day = document.createElement("span");
    day.className = "forecast-name";
    day.textContent = index === 0 ? "Today" : formatDate(date, { weekday: "short" });

    const dateLabel = document.createElement("span");
    dateLabel.className = "forecast-date";
    dateLabel.textContent = formatDate(date, { month: "short", day: "numeric" });

    const icon = document.createElement("span");
    icon.className = "forecast-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = weather.icon;

    const condition = document.createElement("span");
    condition.className = "forecast-condition";
    condition.textContent = weather.label;

    const temperatures = document.createElement("div");
    temperatures.className = "forecast-temperatures";
    const high = document.createElement("span");
    high.className = "forecast-high";
    high.textContent = `${Math.round(daily.temperature_2m_max[index])}°`;
    const low = document.createElement("span");
    low.className = "forecast-low";
    low.textContent = `${Math.round(daily.temperature_2m_min[index])}°`;
    temperatures.append(high, low);
    card.append(day, dateLabel, icon, condition, temperatures);
    fragment.append(card);
  });

  elements.forecast.replaceChildren(fragment);
}

function renderWeather(city, data) {
  const current = data.current;
  const conditions = describeWeather(current.weather_code);
  const locationName = [city.name, city.admin1].filter((part, index, parts) => part && parts.indexOf(part) === index).join(", ");

  elements.location.textContent = locationName;
  elements.country.textContent = city.country || "";
  elements.date.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: data.timezone,
  }).format(new Date(current.time));
  elements.temperature.textContent = `${Math.round(current.temperature_2m)}°`;
  elements.icon.textContent = conditions.icon;
  elements.condition.textContent = conditions.label;
  elements.feelsLike.textContent = `Feels like ${Math.round(current.apparent_temperature)}°`;
  elements.humidity.textContent = `${formatNumber(current.relative_humidity_2m, 0)}%`;
  elements.wind.textContent = `${formatNumber(current.wind_speed_10m, 1)} km/h`;
  elements.precipitation.textContent = `${formatNumber(current.precipitation, 1)} mm`;
  renderForecast(data.daily);
  elements.content.hidden = false;
  setStatus("", false);
}

async function searchCity(cityName) {
  const city = await findCity(cityName);
  const weather = await getWeather(city);
  renderWeather(city, weather);
  localStorage.setItem("weatherline-last-city", cityName);
}

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const cityName = elements.input.value.trim();

  if (!cityName) {
    setStatus("Enter a city name to see its weather.", true);
    elements.input.focus();
    return;
  }

  elements.button.disabled = true;
  elements.button.querySelector("span").textContent = "Searching...";
  elements.content.hidden = true;
  setStatus("Finding your forecast...", false);

  try {
    await searchCity(cityName);
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Something went wrong. Please try again.", true);
  } finally {
    elements.button.disabled = false;
    elements.button.querySelector("span").textContent = "Search";
  }
});

document.querySelectorAll("[data-city]").forEach((button) => {
  button.addEventListener("click", () => {
    elements.input.value = button.dataset.city;
    elements.form.requestSubmit();
  });
});

const savedCity = localStorage.getItem("weatherline-last-city");
elements.input.value = savedCity || "London";
elements.form.requestSubmit();
