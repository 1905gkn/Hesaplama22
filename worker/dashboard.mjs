async function fetchJson(url, headers = {}) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(url, {
      headers: {
        accept: "application/json",
        "user-agent": "Rafex-Hesaplama/1.0 contact@rafex.com.tr",
        ...headers,
      },
      signal: controller.signal,
    });
    if (!response.ok)
      throw new Error(`Harici veri kaynağı ${response.status} yanıtı verdi.`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
async function firstValid(tasks, validate) {
  return Promise.any(
    tasks.map(async (task) => {
      const value = await task();
      if (!validate(value)) throw new Error("Geçersiz veri");
      return value;
    }),
  );
}
function metWeatherCode(symbol = "") {
  if (symbol.includes("thunder")) return 95;
  if (symbol.includes("snow") || symbol.includes("sleet")) return 71;
  if (symbol.includes("rain")) return 61;
  if (symbol.includes("fog")) return 45;
  if (symbol.includes("cloudy")) return 3;
  if (symbol.includes("partlycloudy")) return 2;
  return 0;
}
function istanbulDate(value = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(value);
}
function rateDate(data) {
  if (typeof data?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.date)) return data.date;
  if (!data?.time_last_update_utc) return null;
  const date = new Date(data.time_last_update_utc);
  return Number.isFinite(date.getTime()) ? istanbulDate(date) : null;
}
function createDashboardReader(weatherOnly = false) {
  let cached = null, pending = null, lastWeather = null, refreshAfter = 0;
  return async () => {
    if (cached && Date.now() < refreshAfter) return cached;
    if (pending) return pending;
    pending = refreshDashboardData(weatherOnly).then(result => {
      if (result.weather) {
        result.weather.fetchedAt = Date.now();
        lastWeather = result.weather;
      } else if (lastWeather && Date.now() - lastWeather.fetchedAt <= 21600000) {
        result.weather = { ...lastWeather, cached: true };
      }
      cached = result;
      refreshAfter = Date.now() + (result.weather && !result.weather.cached ? 300000 : 15000);
      return result;
    }).finally(() => { pending = null; });
    return pending;
  };
}
export const dashboardData = createDashboardReader();
export const weatherDashboard = createDashboardReader(true);
async function refreshDashboardData(weatherOnly) {
  const openMeteo =
    "https://api.open-meteo.com/v1/forecast?latitude=40.8025&longitude=29.4398&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=Europe%2FIstanbul";
  const metNorway =
    "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=40.8025&lon=29.4398";
  const frankfurter =
    "https://api.frankfurter.dev/v1/latest?base=EUR&symbols=TRY,USD";
  const exchangeRate = "https://open.er-api.com/v6/latest/EUR";
  const weatherPromise = firstValid(
    [() => fetchJson(openMeteo), () => fetchJson(metNorway)],
    (data) => data?.current
      ? [data.current.temperature_2m, data.current.weather_code, data.current.wind_speed_10m].every(Number.isFinite)
      : Number.isFinite(data?.properties?.timeseries?.[0]?.data?.instant?.details?.air_temperature)
        && Number.isFinite(data?.properties?.timeseries?.[0]?.data?.instant?.details?.wind_speed),
  );
  const ratesPromise = weatherOnly ? Promise.resolve(null) : firstValid(
    [() => fetchJson(frankfurter), () => fetchJson(exchangeRate)],
    (data) => rateDate(data) === istanbulDate() && [data?.rates?.TRY, data?.rates?.USD].every(value => Number.isFinite(Number(value)) && Number(value) > 0),
  );
  const [weatherResult, ratesResult] = await Promise.allSettled([
    weatherPromise,
    ratesPromise,
  ]);
  const result = { updatedAt: new Date().toISOString(), weather: null, rates: null };
  if (weatherResult.status === "fulfilled") {
    const data = weatherResult.value;
    if (data.current) {
      const current = data.current;
      result.weather = {
        location: "Gebze, Kocaeli",
        temperature: current.temperature_2m,
        apparentTemperature: Number.isFinite(current.apparent_temperature) ? current.apparent_temperature : current.temperature_2m,
        weatherCode: current.weather_code,
        windSpeed: current.wind_speed_10m,
        time: current.time,
      };
    } else {
      const point = data.properties.timeseries[0],
        details = point.data.instant.details,
        symbol =
          point.data.next_1_hours?.summary?.symbol_code ||
          point.data.next_6_hours?.summary?.symbol_code ||
          "";
      result.weather = {
        location: "Gebze, Kocaeli",
        temperature: details.air_temperature,
        apparentTemperature: details.air_temperature,
        weatherCode: metWeatherCode(symbol),
        windSpeed: Math.round(details.wind_speed * 36) / 10,
        time: point.time,
      };
    }
  }
  if (ratesResult.status === "fulfilled" && rateDate(ratesResult.value) === istanbulDate()) {
    const data = ratesResult.value,
      eurTry = Number(data.rates.TRY),
      eurUsd = Number(data.rates.USD);
    result.rates = {
      eurTry,
      usdTry: eurTry / eurUsd,
      eurUsd,
      date: rateDate(data),
      source: data.date ? "Frankfurter" : "ExchangeRate-API",
    };
  }
  return result;
}
