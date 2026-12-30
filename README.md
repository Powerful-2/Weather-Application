Responsive Weather Forecast Dashboard

A responsive, API-driven weather application built to the Frontend Mentor Weather App challenge specifications and powered by live meteorological data from the Open-Meteo API.

Table of Contents

• Overview

• Live Features Implemented

• Screenshot

• Links

• How to Run Locally

• How the App Uses the Open-Meteo APIs

• Problems Encountered & Practical Solutions

• What I Learned

• Continued Development

• Author

Overview

Live Features Implemented

• Global City Search (City, State, Country): Translates city queries into exact geographical coordinates and displays the full location context without duplicate region names.

• Live Ticking City Clock (Intl.DateTimeFormat): Displays the searched city's exact local date, hours, minutes, and ticking seconds synced to its IANA timezone (weatherData.timezone).

• Metric & Imperial Unit Conversion: Toggles dynamically between Metric (°C, km/h, mm) and Imperial (°F, mph, in) with synchr\[ Live Weather App Demo\](https://weather-application-bay-theta.vercel.app/)onized API query parameters.

• Dynamic Current Weather & Icon Mapping: Updates current temperature, "Feels Like", humidity, wind speed, precipitation, and WMO weather icons (including clear, cloudy, fog, rain showers, snow, and thunderstorms).

• 7-Day Extended Forecast Grid: Displays daily condition icons alongside minimum and maximum temperatures for the upcoming week.

• Live Ticking City Clock: Updates date, hours, minutes, and seconds every second using each city's IANA timezone.

• Serverless City News Feed: Queries a Vercel Node.js backend (/api/news) combining GNews photo stories with a Google News RSS fallback for fresh local headlines.

• Interactive Multi-Day Hourly Forecast: Caches the full 168-hour payload in memory (globalWeatherData) so switching days in the dropdown updates the hourly timeline immediately without extra network requests.

• Multi-Breakpoint Responsive Design: Adapts cleanly across mobile, tablet (768px+), and desktop (1024px+) layouts using modular stylesheets (weather.css, tablets.css, desktop.css).

• Accessibility & Error Handling: Includes aria-live="polite" status updates, descriptive weather icon alt text, keyboard :focus-visible indicators, and HTTP response.ok validation.

• Responsive & Accessible UI: Adapts cleanly across mobile, tablet, and desktop screens with ARIA live regions, descriptive icon alt text, and broken-image protection.

Screenshot: [Weather & News Dashboard Preview](./assets/images/desktop.png)

Links

• GitHub Repository: https://github.com/Powerful-2/Weather-Application

• Live Site URL: (https://weather-application-bay-theta.vercel.app/)

How to Run Locally

1. Clone this repository to your machine:bash
   git clone https://github.com

2. Open the project folder in VS Code.
3. Right-click on index.html and select Open with Live Server.
4. Search for any city (such as Lagos, Surulere, London, or Tokyo) and toggle units using the Units button in the top-right header.

How the App Uses the Open-Meteo APIs

Because weather forecast endpoints require geographic coordinates rather than plain-text city names, the application runs a two-stage asynchronous pipeline:

1. Open-Meteo Geocoding API (/v1/search):
   • Takes the user's search query (encodeURIComponent(city)) and resolves it to latitude, longitude, name, admin1 (state/region), and country.
   • Validates response.ok and alerts the user if a location cannot be found.
2. Open-Meteo Forecast API (/v1/forecast):
   • Feeds the resolved latitude and longitude along with timezone=auto and active unit parameters (fahrenheit, mph, inch when Imperial is selected).
   • Returns current telemetry, a 7-day daily summary, and a 168-hour timeline array in one payload.
3. Vercel Serverless News Pipeline (/api/news.js): Protects GNEWS_API_KEY on the server, fetches country-matched GNews articles with images, removes duplicate titles, and fills remaining slots from Google News RSS for recent local stories.

Explaining my Multi-Timezone Live Clock & Hourly Forecast:
• Instead of relying on the user's local system clock, I anchored both the hourly forecast offset and a setInterval Intl.DateTimeFormat clock to the IANA timezone returned by the weather API, clearing old intervals on every new search.

Explaining Your Geolocation Auto-Detection (With Fallback)
• I built an asynchronous(Non-blocking) startup flow using navigator.geolocation and reverse geocoding to auto-load the visitor's local weather and news, with a graceful fallback to a default city if location permission is declined.

("asynchronous startup flow"), it means your website doesn't freeze while asking for the user's location or fetching weather and news data—it sends those requests in the background and updates the screen as soon as the answers arrive.

Problems Encountered & Practical Solutions

1. Competing Hourly Containers & Static Placeholder Cards

• The Problem: The HTML originally contained eight hardcoded sample .hourly-card elements inside .hourly-cards-slider, while JavaScript was rendering live data into a separate .hourly-list-wrapper container that was hidden at tablet widths. As a result, changing the day selector had no visible effect on tablets and laptops.

• The Practical Solution: Removed the static placeholder cards and duplicate .hourly-list-wrapper markup, establishing .hourly-cards-slider as the single visible container across all breakpoints.

2. Multi-Timezone Clock & Hourly Offset Mismatches

• The Problem: Using new Date().getHours() relied on the visitor's local system clock rather than the searched city's timezone, causing users in Lagos searching for cities like London or Tokyo to see the wrong starting hour and date.

• The Practical Solution: Sliced the starting hour directly from the API's local timestamp (globalWeatherData.current.time.slice(11, 13)) and powered a live ticking clock using Intl.

DateTimeFormat with weatherData.timezone.
• Code Example:javascript
const updateLiveClock = () => {
const now = new Date();
const formattedDate = now.toLocaleDateString('en-US', {
timeZone: cityTimeZone,
weekday: 'long',
month: 'short',
day: 'numeric',
year: 'numeric'
});
const formattedTime = now.toLocaleTimeString('en-US', {
timeZone: cityTimeZone,
hour: 'numeric',
minute: '2-digit',
second: '2-digit',
hour12: true
});
currentDate.textContent = `${formattedDate} • ${formattedTime}`;
};
Use code with caution.

3. Desktop Grid Blowout & Text Wrapping Overlaps

• The Problem: Fixed widths inherited from tablets.css (720px cards and fixed 34px heading heights) caused multi-line city names like "Jerusalem, Israel" to overlap the date on tablets and pushed the left grid column underneath the hourly sidebar on 1024px–1280px laptop screens.

• The Practical Solution: Replaced fixed heights with height: auto, applied minmax(0, 1fr) and min-width: 0 on desktop grid tracks, and used fluid clamp() font sizing so cards adapt smoothly from 1024px laptops up to 1440px+ monitors.

4. Broken NodeList Indexing & Duplicate Stylesheet Imports

• The Problem: Assigning values directly to a NodeList overwrote elements instead of populating all four detail cards, while loading tablets.css and desktop.css via both @import in weather.css and <link> tags in index.html caused duplicate cascade overrides.

• The Practical Solution: Indexed detailValues[0] through detailValues[3] explicitly and removed the redundant @import rules from weather.css so media-qualified <link> tags own each breakpoint cleanly.

• Code Example:javascript
detailValues[0].textContent = `${Math.round(cur.apparent_temperature)}°`;
detailValues[1].textContent = `${Math.round(cur.relative_humidity_2m)}%`;
detailValues[2].textContent = `${Math.round(cur.wind_speed_10m)} ${windUnit}`;
detailValues[3].textContent = `${cur.precipitation} ${precipUnit}`;
Use code with caution.

5. Scope Isolation & Client-Side Payload Caching

• The Problem: Live-reloading tools triggered duplicate global variable declarations, and local function variables disappeared after fetching, preventing the day dropdown from re-rendering hourly forecasts without another network call.

• The Practical Solution: Wrapped the script in an Immediately Invoked Function Expression (IIFE) and cached the fetched payload in globalWeatherData so day-offset changes render instantaneously.

6. Protecting Secret API Keys:
   • Moved GNews requests into a Vercel serverless function (/api/news.js) backed by .env.local and Vercel Environment Variables.

What I Learned

• Single Source of Truth: Keeping one active DOM target and centralized state (currentUnit, activeCity, globalWeatherData) makes interactive features like unit conversion and day filtering far easier to maintain.

• Defensive CSS Grid Sizing: CSS Grid 1fr tracks will not shrink below their widest child unless constrained with minmax(0, 1fr) and min-width: 0.

• Timezone-Aware UI: Never assume the browser's Date object matches the timezone of external API data; always anchor date/time formatting to the location's IANA timezone.

• Built-In Accessibility: Meaningful alt text, aria-live regions, proper form labels, and visible :focus-visible outlines are essential parts of completing a UI component.

• Building full-stack features with Node.js serverless functions and environment variables on Vercel.

How I achieved this:
Instead of letting the user's browser talk directly to the News API (which would expose your private API key), you built a small "middleman" script on Vercel's server to fetch the news safely.
Here is an easy way to explain how it works to anyone—whether in an interview or to another developer:

1. The Problem (Why Frontend Alone Wasn't Enough)
   • Normally, JavaScript in weather.js runs inside the visitor's browser.
   • If I put my GNEWS_API_KEY directly in weather.js, anyone could open Inspect from my DevTools and steal my secret key.

2. How I Solved It (The 3-Step Flow)

1. Created a Backend File (api/news.js): On Vercel, simply putting a Node.js file inside an api/ folder automatically turns it into a live backend URL (/api/news) without needing to build or maintain a whole separate Express server.

2. Hid the Key in Environment Variables: You saved your secret key inside .env.local on your laptop and in Vercel's Project Settings (GNEWS_API_KEY). Your code reads it safely on the server using process.env.GNEWS_API_KEY, so the key never appears on GitHub or in the browser.

3. Connected Frontend to Backend:
   • When a user searches for Lagos, the browser asks your own safe endpoint: /api/news?city=Lagos&country=Nigeria.
   • My Node.js function on Vercel attaches the hidden key, fetches the headlines from GNews (and falls back to Google News RSS if needed), cleans out duplicate titles, and hands the finished list back to the browser.

Short Answer: I used a Vercel Node.js serverless function (/api/news.js) as a secure backend proxy with environment variables so my frontend could fetch and combine live city news from GNews and Google News RSS without exposing my private API key

Continued Development

•## Continued Development

- Persistent Unit Preferences: Save the user's selected unit system (Metric or Imperial) in `localStorage` so it stays remembered on page reload.
- Favorite & Recently Searched Cities: Allow users to bookmark frequently checked locations for one-click switching.
- Air Quality Index (AQI) & Severe Weather Alerts: Integrate real-time air quality metrics and extreme weather warnings alongside the daily forecast.

Author
• Name: Prince Chinonso
• Frontend Mentor: @PrinceChinonso
