(function () {
  "use strict";

  // 1. DOM ELEMENT SELECTORS
  const searchForm = document.querySelector(".search-container");
  const searchInput = document.getElementById("citySearch");
  const unitsBtn = document.querySelector(".units-btn");
  const cityName = document.querySelector(".location-info h2");
  const currentDate = document.querySelector(".location-info p");
  const currentTemp = document.querySelector(".temperature");
  const currentIcon = document.querySelector(".temperature-container img");
  const detailValues = document.querySelectorAll(
    ".weather-details .detail-value",
  );
  const dailyGrid = document.querySelector(".daily-grid");
  const hourlyWrapper = document.querySelector(".hourly-cards-slider");
  const daySelector = document.getElementById("daySelector");

  let globalWeatherData = null;
  let currentUnit = "metric";
  let activeCity = "Berlin";
  let clockInterval = null;

  function getWeatherIcon(code) {
    if (code === 0) return "./assets/images/icon-sunny.webp";
    if (code >= 1 && code <= 3)
      return "./assets/images/icon-partly-cloudy.webp";
    if (code >= 45 && code <= 48) return "./assets/images/icon-fog.webp";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
      return "./assets/images/icon-rain.webp";
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86))
      return "./assets/images/icon-snow.webp";
    if (code >= 95) return "./assets/images/icon-storm.webp";
    return "./assets/images/icon-overcast.webp";
  }

  function getWeatherDescription(code) {
    if (code === 0) return "Sunny";
    if (code >= 1 && code <= 3) return "Partly cloudy";
    if (code >= 45 && code <= 48) return "Foggy";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
      return "Rainy";
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86))
      return "Snowy";
    if (code >= 95) return "Thunderstorm";
    return "Overcast";
  }

  function formatDayName(dateString) {
    const date = new Date(`${dateString}T00:00:00`);
    return date.toLocaleDateString("en-US", { weekday: "short" });
  }

  function formatHourString(timeString) {
    let hours = Number(timeString.slice(11, 13));
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${hours} ${ampm}`;
  }

  async function getLiveWeather(city) {
    try {
      const geoUrl = [
        "https://",
        "geocoding-api.",
        "open-meteo.com",
        "/v1/search?name=",
        encodeURIComponent(city),
        "&count=1&language=en&format=json",
      ].join("");

      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) {
        throw new Error(`Geocoding service error (${geoRes.status})`);
      }

      const geoData = await geoRes.json();
      if (!geoData.results || geoData.results.length === 0) {
        alert("Location name not found! Please check your spelling.");
        return;
      }

      activeCity = city;
      const firstResult = geoData.results[0];
      const { latitude, longitude, name, admin1, country } = firstResult;

      const unitParams =
        currentUnit === "imperial"
          ? "&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch"
          : "";

      const weatherUrl = [
        "https://",
        "api.",
        "open-meteo.com",
        "/v1/forecast?latitude=",
        latitude,
        "&longitude=",
        longitude,
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&hourly=temperature_2m,weather_code&timezone=auto",
        unitParams,
      ].join("");

      const weatherRes = await fetch(weatherUrl);
      if (!weatherRes.ok) {
        throw new Error(`Weather service error (${weatherRes.status})`);
      }

      const weatherData = await weatherRes.json();
      if (!weatherData.current || !weatherData.daily || !weatherData.hourly) {
        throw new Error("Incomplete weather data received from API.");
      }

      globalWeatherData = weatherData;

      const locationParts = [name, admin1, country].filter(
        (part, index, arr) => part && arr.indexOf(part) === index,
      );
      if (cityName) cityName.textContent = locationParts.join(", ");

      if (currentTemp) {
        currentTemp.textContent = `${Math.round(weatherData.current.temperature_2m)}°`;
      }
      if (currentIcon) {
        currentIcon.src = getWeatherIcon(weatherData.current.weather_code);
        currentIcon.alt = getWeatherDescription(
          weatherData.current.weather_code,
        );
      }

      // Update Local Date & Time using the searched city's timestamp
      // Live ticking local Date, Minutes & Seconds for the searched city
      if (currentDate) {
        if (clockInterval) clearInterval(clockInterval);

        const cityTimeZone = weatherData.timezone || "UTC";

        const updateLiveClock = () => {
          const now = new Date();
          const formattedDate = now.toLocaleDateString("en-US", {
            timeZone: cityTimeZone,
            weekday: "long",
            month: "short",
            day: "numeric",
            year: "numeric",
          });
          const formattedTime = now.toLocaleTimeString("en-US", {
            timeZone: cityTimeZone,
            hour: "numeric",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          });
          currentDate.textContent = `${formattedDate} • ${formattedTime}`;
        };

        updateLiveClock(); // Show immediately without 1-second delay
        clockInterval = setInterval(updateLiveClock, 1000);
      }

      if (detailValues && detailValues.length >= 4) {
        const cur = weatherData.current;
        const windUnit = currentUnit === "imperial" ? "mph" : "km/h";
        const precipUnit = currentUnit === "imperial" ? "in" : "mm";

        detailValues[0].textContent = `${Math.round(cur.apparent_temperature)}°`;
        detailValues[1].textContent = `${Math.round(cur.relative_humidity_2m)}%`;
        detailValues[2].textContent = `${Math.round(cur.wind_speed_10m)} ${windUnit}`;
        detailValues[3].textContent = `${cur.precipitation} ${precipUnit}`;
      }

      if (dailyGrid) {
        dailyGrid.innerHTML = "";
        const dailyData = weatherData.daily;
        let dailyHTML = "";

        dailyData.time.forEach((dateString, index) => {
          const code = dailyData.weather_code[index];
          dailyHTML += `
            <div class="day-card">
              <span>${formatDayName(dateString)}</span>
              <img src="${getWeatherIcon(code)}" alt="${getWeatherDescription(code)}">
              <div class="temp-range">
                <span>${Math.round(dailyData.temperature_2m_min[index])}°</span>
                <span>${Math.round(dailyData.temperature_2m_max[index])}°</span>
              </div>
            </div>
          `;
        });
        dailyGrid.insertAdjacentHTML("beforeend", dailyHTML);
      }

      if (daySelector) daySelector.value = "0";
      updateHourlyUI(0);
    } catch (err) {
      console.error("API Fetch Error:", err);
      alert("Unable to load weather data right now. Please try again later.");
    }
  }

  function updateHourlyUI(dayOffset) {
    if (!hourlyWrapper || !globalWeatherData) return;

    hourlyWrapper.innerHTML = "";
    const hourlyData = globalWeatherData.hourly;

    let startIdx = dayOffset * 24;
    if (dayOffset === 0) {
      startIdx += Number(globalWeatherData.current.time.slice(11, 13));
    }

    let hourlyHTML = "";
    for (let i = startIdx; i < startIdx + 8; i++) {
      if (!hourlyData.time[i]) break;
      const code = hourlyData.weather_code[i];

      hourlyHTML += `
        <div class="hourly-card">
          <img src="${getWeatherIcon(code)}" alt="${getWeatherDescription(code)}">
          <span>${formatHourString(hourlyData.time[i])}</span>
          <span>${Math.round(hourlyData.temperature_2m[i])}°</span>
        </div>
      `;
    }
    hourlyWrapper.insertAdjacentHTML("beforeend", hourlyHTML);
  }

  if (searchForm && searchInput) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = searchInput.value.trim();
      if (query) {
        getLiveWeather(query);
        searchInput.value = "";
      }
    });
  }

  if (unitsBtn) {
    unitsBtn.addEventListener("click", () => {
      currentUnit = currentUnit === "metric" ? "imperial" : "metric";
      const label = unitsBtn.querySelector("span");
      if (label) {
        label.textContent =
          currentUnit === "metric" ? "Units (°C)" : "Units (°F)";
      }
      getLiveWeather(activeCity);
    });
  }

  if (daySelector) {
    daySelector.addEventListener("change", (event) => {
      const selectedDayOffset = parseInt(event.target.value, 10);
      updateHourlyUI(selectedDayOffset);
    });
  }

  getLiveWeather(activeCity);
})();
