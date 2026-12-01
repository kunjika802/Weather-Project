let form = document.querySelector("#form");
let input = document.querySelector("#city");
let btn = document.querySelector("#submitBtn");
let weather = document.querySelector("#weather");

// Form submission
form.addEventListener("submit", (e) => {
    e.preventDefault();

    let city = input.value.trim();

    if (city.length < 2) {
        weather.innerHTML = `
            <p class="error-message">
                Please enter a valid city name.
            </p>
        `;
        return;
    }

    knowCordinates(city);
});


 //Find city coordinates
async function knowCordinates(city) {

    btn.disabled = true;
    btn.textContent = "Searching...";

    weather.innerHTML = `
        <p class="status-message">
            Finding your city...
        </p>
    `;

    try {
        let geoURL = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        let response = await fetch(geoURL);

        if (!response.ok) {
            throw new Error("Unable to find the city.");
        }

        let data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error("City not found. Please check the spelling.");
        }

        let cityData = data.results[0];

        let latitude = cityData.latitude;
        let longitude = cityData.longitude;

        let locationName = [
            cityData.name,
            cityData.admin1,
            cityData.country
        ].filter(Boolean).join(", ");

        console.log("City:", locationName);
        console.log("Latitude:", latitude);
        console.log("Longitude:", longitude);

        await knowWeather(latitude, longitude, locationName);

    } catch (error) {

        weather.innerHTML = `
            <p class="error-message" role="alert">
                ${error.message}
            </p>
        `;

        console.error(error);

    } finally {
        btn.disabled = false;
        btn.textContent = "Search";
    }
}


// Get weather and AQI data
async function knowWeather(latitude, longitude, locationName) {

    let weatherURL =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`;

    let aqiURL =
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi&timezone=auto`;

    let [weatherResponse, aqiResponse] = await Promise.all([
        fetch(weatherURL),
        fetch(aqiURL)
    ]);

    if (!weatherResponse.ok) {
        throw new Error("Unable to fetch weather information.");
    }

    let weatherData = await weatherResponse.json();

    let aqiData = null;

    // Weather can still be displayed if AQI is temporarily unavailable.
    if (aqiResponse.ok) {
        aqiData = await aqiResponse.json();
    }

    let current = weatherData.current;

    let temperature = current.temperature_2m;
    let humidity = current.relative_humidity_2m;
    let feelsLike = current.apparent_temperature;
    let wind = current.wind_speed_10m;
    let weatherCode = current.weather_code;

    let aqi = aqiData?.current?.us_aqi ?? null;

    console.log("Temperature:", temperature);
    console.log("Humidity:", humidity);
    console.log("AQI:", aqi);

    displayWeather(
        locationName,
        temperature,
        humidity,
        feelsLike,
        wind,
        weatherCode,
        aqi
    );
}


// Convert weather codes into descriptions
function getWeatherInfo(code) {

    const weatherConditions = {
        0: ["☀️", "Clear Sky"],
        1: ["🌤️", "Mainly Clear"],
        2: ["⛅", "Partly Cloudy"],
        3: ["☁️", "Overcast"],
        45: ["🌫️", "Foggy"],
        48: ["🌫️", "Depositing Rime Fog"],
        51: ["🌦️", "Light Drizzle"],
        53: ["🌦️", "Moderate Drizzle"],
        55: ["🌧️", "Dense Drizzle"],
        61: ["🌧️", "Slight Rain"],
        63: ["🌧️", "Moderate Rain"],
        65: ["🌧️", "Heavy Rain"],
        71: ["🌨️", "Slight Snow"],
        73: ["❄️", "Moderate Snow"],
        75: ["❄️", "Heavy Snow"],
        80: ["🌦️", "Rain Showers"],
        81: ["🌧️", "Moderate Rain Showers"],
        82: ["⛈️", "Heavy Rain Showers"],
        95: ["⛈️", "Thunderstorm"],
        96: ["⛈️", "Thunderstorm with Hail"],
        99: ["⛈️", "Heavy Thunderstorm"]
    };

    return weatherConditions[code] || ["🌡️", "Weather Unavailable"];
}


// Get AQI category
function getAQIInfo(aqi) {

    if (aqi === null || !Number.isFinite(aqi)) {
        return {
            category: "Unavailable",
            className: "",
            description: "Air quality data is currently unavailable."
        };
    }

    if (aqi <= 50) {
        return {
            category: "Good",
            className: "aqi-good",
            description: "Air quality is satisfactory."
        };
    }

    if (aqi <= 100) {
        return {
            category: "Moderate",
            className: "aqi-moderate",
            description: "Acceptable air quality."
        };
    }

    if (aqi <= 150) {
        return {
            category: "Unhealthy for Sensitive Groups",
            className: "aqi-sensitive",
            description: "Some sensitive people may be affected."
        };
    }

    if (aqi <= 200) {
        return {
            category: "Unhealthy",
            className: "aqi-unhealthy",
            description: "Air quality is unhealthy."
        };
    }

    if (aqi <= 300) {
        return {
            category: "Very Unhealthy",
            className: "aqi-very-unhealthy",
            description: "Air quality is very unhealthy."
        };
    }

    return {
        category: "Hazardous",
        className: "aqi-hazardous",
        description: "Air quality is hazardous."
    };
}


// Display weather on the webpage
function displayWeather(
    locationName,
    temperature,
    humidity,
    feelsLike,
    wind,
    weatherCode,
    aqi
) {

    let [emoji, description] = getWeatherInfo(weatherCode);

    let aqiInfo = getAQIInfo(aqi);

    weather.innerHTML = `

        <section class="weather-main">

            <h2 class="location-name">
                ${locationName}
            </h2>

            <div class="weather-emoji" aria-hidden="true">
                ${emoji}
            </div>

            <p class="temperature">
                ${temperature}°
            </p>

            <p class="weather-description">
                ${description}
            </p>

            <p class="feels-like">
                Feels like ${feelsLike}°C
            </p>

        </section>


        <section class="weather-grid" aria-label="Current weather details">

            <article class="weather-card">

                <div class="card-heading">
                    <span class="card-icon" aria-hidden="true">🌡️</span>
                    Temperature
                </div>

                <p class="card-value">
                    ${temperature}°C
                </p>

                <p class="card-description">
                    Current temperature in your city.
                </p>

            </article>


            <article class="weather-card">

                <div class="card-heading">
                    <span class="card-icon" aria-hidden="true">💧</span>
                    Humidity
                </div>

                <p class="card-value">
                    ${humidity}%
                </p>

                <p class="card-description">
                    Relative humidity in the atmosphere.
                </p>

            </article>


            <article class="weather-card">

                <div class="card-heading">
                    <span class="card-icon" aria-hidden="true">🍃</span>
                    Air Quality
                </div>

                <p class="card-value ${aqiInfo.className}">
                    ${aqi === null ? "N/A" : aqi}
                </p>

                <p class="card-description">
                    ${aqiInfo.category}
                </p>

                <p class="card-description">
                    ${aqiInfo.description}
                </p>

                <p class="card-description">
                    US AQI scale
                </p>

            </article>


            <article class="weather-card">

                <div class="card-heading">
                    <span class="card-icon" aria-hidden="true">🌬️</span>
                    Wind Speed
                </div>

                <p class="card-value">
                    ${wind}
                </p>

                <p class="card-description">
                    Kilometres per hour (km/h).
                </p>

            </article>

        </section>

    `;

}