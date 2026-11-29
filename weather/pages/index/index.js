var WEATHER_CACHE_KEY = "last_weather";
var CITY_KEY = "weather_city";
var SELECTED_DAY_KEY = "selected_weather_day";
var CITY_LIST = require("../../data/china-cities.js");
var POPULAR_CITY_NAMES = ["北京", "上海", "广州", "深圳", "杭州", "成都", "武汉", "西安", "南京", "重庆"];

function parseResponse(data) {
  return typeof data === "string" ? JSON.parse(data) : data;
}

function datasetValue(event, key) {
  var target = event && event.currentTarget;
  var dataset = target && target.dataset ? target.dataset : {};
  return dataset[key] !== undefined ? dataset[key] : dataset["data-" + key];
}

function numberText(value, digits) {
  if (value === null || value === undefined || isNaN(Number(value))) return "—";
  return digits ? Number(value).toFixed(digits) : String(Math.round(Number(value)));
}

function shortTime(value) {
  var text = String(value || "");
  return text.indexOf("T") >= 0 ? text.substring(text.indexOf("T") + 1, text.indexOf("T") + 6) : "—";
}

function windDirection(value) {
  if (value === null || value === undefined || isNaN(Number(value))) return "—";
  var names = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
  return names[Math.round(Number(value) / 45) % 8];
}

function weatherInfo(code) {
  if (code === 0) return { text: "晴", icon: "☀️" };
  if (code === 1 || code === 2) return { text: "多云", icon: "🌤️" };
  if (code === 3) return { text: "阴", icon: "☁️" };
  if (code === 45 || code === 48) return { text: "雾", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { text: "毛毛雨", icon: "🌦️" };
  if (code >= 61 && code <= 67) return { text: "雨", icon: "🌧️" };
  if (code >= 71 && code <= 77) return { text: "雪", icon: "🌨️" };
  if (code >= 80 && code <= 82) return { text: "阵雨", icon: "🌦️" };
  if (code >= 85 && code <= 86) return { text: "阵雪", icon: "🌨️" };
  if (code >= 95) return { text: "雷雨", icon: "⛈️" };
  return { text: "未知", icon: "🌡️" };
}

function weekName(dateText, index) {
  if (index === 0) return "今天";
  if (index === 1) return "明天";
  var names = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  return names[new Date(dateText + "T12:00:00").getDay()];
}

function findCity(name) {
  for (var i = 0; i < CITY_LIST.length; i++) {
    if (CITY_LIST[i].name === name) return CITY_LIST[i];
  }
  return null;
}

function popularCities() {
  var result = [];
  for (var i = 0; i < POPULAR_CITY_NAMES.length; i++) {
    var city = findCity(POPULAR_CITY_NAMES[i]);
    if (city) result.push(city);
  }
  return result;
}

function searchCities(keyword) {
  var query = (keyword || "").replace(/^\s+|\s+$/g, "").toLowerCase();
  if (!query) return { total: POPULAR_CITY_NAMES.length, cities: popularCities() };
  var matches = [];
  var total = 0;
  for (var i = 0; i < CITY_LIST.length; i++) {
    var city = CITY_LIST[i];
    if (city.name.indexOf(query) >= 0 || city.province.indexOf(query) >= 0 || city.pinyin.indexOf(query) >= 0) {
      total++;
      if (matches.length < 12) matches.push(city);
    }
  }
  return { total: total, cities: matches };
}

Page({
  data: {
    city: "上海",
    cityInput: "",
    showCityResults: false,
    cityResultCount: 0,
    cityResults: [],
    loading: false,
    error: "",
    hasData: false,
    updatedAt: "",
    current: {},
    daily: []
  },

  onLoad: function() {
    var saved = wx.getStorageSync(CITY_KEY);
    var city = saved || findCity("上海");
    var self = this;
    this.loadCached("");
    setTimeout(function() { self.loadWeather(city, false); }, 50);
  },

  onCityInput: function(e) {
    var value = e.detail.value || "";
    var result = searchCities(value);
    this.setData({
      cityInput: value,
      showCityResults: true,
      cityResultCount: result.total,
      cityResults: result.cities
    });
  },

  searchCity: function() {
    var result = searchCities(this.data.cityInput);
    this.setData({
      showCityResults: true,
      cityResultCount: result.total,
      cityResults: result.cities
    });
  },

  selectCity: function(e) {
    var index = Number(datasetValue(e, "index"));
    var city = this.data.cityResults[index];
    if (!city) return;
    city.timezone = "Asia/Shanghai";
    this.setData({ cityInput: "", showCityResults: false });
    var self = this;
    setTimeout(function() { self.loadWeather(city, true); }, 20);
  },

  refreshWeather: function() {
    var city = wx.getStorageSync(CITY_KEY) || findCity("上海");
    var self = this;
    setTimeout(function() { self.loadWeather(city, false); }, 20);
  },

  openDay: function(e) {
    var index = Number(datasetValue(e, "index"));
    var day = this.data.daily[index];
    if (!day) return;
    wx.setStorageSync(SELECTED_DAY_KEY, { city: this.data.city, updatedAt: this.data.updatedAt, day: day });
    wx.navigateTo({ url: "/pages/detail/detail" });
  },

  loadWeather: function(city, saveCity, retried) {
    var self = this;
    this.setData({ loading: true, error: "", city: city.name });
    var url = "https://api.open-meteo.com/v1/forecast" +
      "?latitude=" + city.latitude +
      "&longitude=" + city.longitude +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,cloud_cover,visibility" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset,uv_index_max,wind_speed_10m_max,wind_gusts_10m_max" +
      "&timezone=" + encodeURIComponent(city.timezone || "auto") +
      "&forecast_days=7";

    wx.request({
      url: url,
      timeout: 15000,
      success: function(res) {
        try {
          var body = parseResponse(res.data);
          if (!body.current || !body.daily) throw new Error("天气服务返回数据不完整");
          var info = weatherInfo(body.current.weather_code);
          var daily = [];
          for (var i = 0; i < body.daily.time.length; i++) {
            var dayInfo = weatherInfo(body.daily.weather_code[i]);
            daily.push({
              date: body.daily.time[i].substring(5),
              week: weekName(body.daily.time[i], i),
              icon: dayInfo.icon,
              weatherText: dayInfo.text,
              max: Math.round(body.daily.temperature_2m_max[i]),
              min: Math.round(body.daily.temperature_2m_min[i]),
              rain: body.daily.precipitation_probability_max[i] == null ? "—" : Math.round(body.daily.precipitation_probability_max[i]),
              rainAmount: numberText(body.daily.precipitation_sum[i], 1),
              sunrise: shortTime(body.daily.sunrise[i]),
              sunset: shortTime(body.daily.sunset[i]),
              uv: numberText(body.daily.uv_index_max[i], 1),
              windMax: numberText(body.daily.wind_speed_10m_max[i], 0),
              gustMax: numberText(body.daily.wind_gusts_10m_max[i], 0)
            });
          }
          var data = {
            city: city.name,
            loading: false,
            error: "",
            hasData: true,
            updatedAt: body.current.time ? body.current.time.replace("T", " ") : "刚刚",
            current: {
              icon: info.icon,
              weatherText: info.text,
              temperature: Math.round(body.current.temperature_2m),
              apparent: Math.round(body.current.apparent_temperature),
              humidity: Math.round(body.current.relative_humidity_2m),
              windSpeed: Math.round(body.current.wind_speed_10m),
              windDirection: windDirection(body.current.wind_direction_10m),
              windGust: numberText(body.current.wind_gusts_10m, 0),
              pressure: numberText(body.current.pressure_msl, 0),
              visibility: body.current.visibility == null ? "—" : numberText(body.current.visibility / 1000, 1),
              cloudCover: numberText(body.current.cloud_cover, 0),
              precipitation: numberText(body.current.precipitation, 1),
              todayMax: daily[0].max,
              todayMin: daily[0].min,
              rainChance: daily[0].rain,
              uv: daily[0].uv,
              sunrise: daily[0].sunrise,
              sunset: daily[0].sunset
            },
            daily: daily
          };
          self.setData(data);
          wx.setStorageSync(WEATHER_CACHE_KEY, data);
          if (saveCity) wx.setStorageSync(CITY_KEY, city);
        } catch (e) {
          self.loadCached("天气数据解析失败：" + e.message);
        }
      },
      fail: function() {
        if (!retried) {
          setTimeout(function() { self.loadWeather(city, saveCity, true); }, 800);
        } else {
          self.loadCached("网络不可用，显示上次成功获取的数据");
        }
      }
    });
  },

  loadCached: function(message) {
    var cached = wx.getStorageSync(WEATHER_CACHE_KEY);
    if (cached && cached.hasData) {
      cached.loading = false;
      cached.error = message;
      this.setData(cached);
    } else {
      this.setData({ loading: false, error: message, hasData: false });
    }
  }
});
