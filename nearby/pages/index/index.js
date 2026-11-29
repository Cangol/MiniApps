var CACHE_KEY = "nearby_cache";
var SELECTED_PLACE_KEY = "selected_nearby_place";
var CATEGORIES = [
  { key: "restaurant", label: "餐饮", query: "restaurant" },
  { key: "parking", label: "停车" }, { key: "fuel", label: "加油" },
  { key: "charging_station", label: "充电" }, { key: "hospital", label: "医疗" }
];
function body(data) { return typeof data === "string" ? JSON.parse(data) : data; }
function radians(v) { return v * Math.PI / 180; }
function distance(a, b, c, d) { var x = radians(c - a), y = radians(d - b); var q = Math.sin(x/2)*Math.sin(x/2)+Math.cos(radians(a))*Math.cos(radians(c))*Math.sin(y/2)*Math.sin(y/2); return 6371*2*Math.atan2(Math.sqrt(q),Math.sqrt(1-q)); }
function datasetValue(event, key) { var target = event && event.currentTarget, dataset = target && target.dataset ? target.dataset : {}; return dataset[key] !== undefined ? dataset[key] : dataset["data-" + key]; }
function boundingBox(latitude, longitude, radiusKm) { var latDelta = radiusKm / 111.32, lonDelta = radiusKm / (111.32 * Math.cos(radians(latitude))); return [(longitude - lonDelta).toFixed(5), (latitude - latDelta).toFixed(5), (longitude + lonDelta).toFixed(5), (latitude + latDelta).toFixed(5)].join(","); }
function label(type) { return { restaurant: "餐饮", cafe: "咖啡", parking: "停车", fuel: "加油", charging_station: "充电", hospital: "医疗" }[type] || "周边"; }
function mapImage(latitude, longitude) {
  var zoom = 16, tiles = Math.pow(2, zoom);
  var x = Math.floor((longitude + 180) / 360 * tiles);
  var latitudeRadians = radians(latitude);
  var y = Math.floor((1 - Math.log(Math.tan(latitudeRadians) + 1 / Math.cos(latitudeRadians)) / Math.PI) / 2 * tiles);
  return "https://tile.openstreetmap.org/" + zoom + "/" + x + "/" + y + ".png";
}
function mapTiles(latitude, longitude) {
  var zoom = 16, tiles = Math.pow(2, zoom);
  var x = Math.floor((longitude + 180) / 360 * tiles);
  var latitudeRadians = radians(latitude);
  var y = Math.floor((1 - Math.log(Math.tan(latitudeRadians) + 1 / Math.cos(latitudeRadians)) / Math.PI) / 2 * tiles);
  return [
    "https://tile.openstreetmap.org/" + zoom + "/" + x + "/" + y + ".png",
    "https://tile.openstreetmap.org/" + zoom + "/" + (x + 1) + "/" + y + ".png",
    "https://tile.openstreetmap.org/" + zoom + "/" + x + "/" + (y + 1) + ".png",
    "https://tile.openstreetmap.org/" + zoom + "/" + (x + 1) + "/" + (y + 1) + ".png"
  ];
}
function categoryTabs(active) { var result = []; for (var i = 0; i < CATEGORIES.length; i++) result.push({ key: CATEGORIES[i].key, label: CATEGORIES[i].label, activeClass: CATEGORIES[i].key === active ? "active" : "" }); return result; }

Page({
  data: { cityInput: "上海", city: "上海", loading: false, empty: false, error: "", places: [], active: "restaurant", categories: categoryTabs("restaurant") },
  onLoad: function() { var cached = wx.getStorageSync(CACHE_KEY); if (cached) { cached.empty = !cached.places || cached.places.length === 0; this.setData(cached); } var self = this; setTimeout(function() { self.search(); }, 20); },
  onCityInput: function(e) { this.setData({ cityInput: e.detail.value }); },
  selectCategory: function(e) {
    var key = datasetValue(e, "key");
    if (!key) return;
    this.setData({ active: key, categories: categoryTabs(key), places: [], empty: false });
    if (this.currentLocation) this.loadPlaces(this.currentLocation, key); else this.search();
  },
  search: function() {
    var city = (this.data.cityInput || "").replace(/^\s+|\s+$/g, ""); if (!city) { wx.showToast({ title: "请输入城市" }); return; }
    this.setData({ loading: true, empty: false, error: "" }); var self = this;
    setTimeout(function() {
      wx.request({
        url: "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(city) + "&count=1&language=zh&format=json", timeout: 15000,
        success: function(res) { try { var data = body(res.data); if (!data.results || !data.results.length) throw new Error("未找到城市"); self.currentLocation = data.results[0]; self.loadPlaces(self.currentLocation, self.data.active); } catch (e) { self.fail(e.message); } },
        fail: function() { self.fail("城市查询失败，请检查网络"); }
      });
    }, 20);
  },
  loadPlaces: function(location, category) {
    var self = this; var lat = location.latitude, lon = location.longitude;
    var osmTag = "amenity:" + category;
    var bounds = boundingBox(lat, lon, 10);
    this.setData({ loading: true, empty: false, error: "", places: [] });
    wx.request({
      url: "https://photon.komoot.io/api/?q=" + encodeURIComponent(location.name) + "&lat=" + lat + "&lon=" + lon + "&bbox=" + bounds + "&osm_tag=" + encodeURIComponent(osmTag) + "&limit=40&lang=zh", timeout: 25000,
      success: function(res) {
        try {
          var data = body(res.data), result = [], seen = {};
          for (var i = 0; i < data.features.length; i++) {
            var feature = data.features[i], props = feature.properties || {}, coords = feature.geometry && feature.geometry.coordinates;
            var name = props.name, pLon = coords && coords[0], pLat = coords && coords[1], km = pLat && pLon ? distance(lat, lon, pLat, pLon) : 999;
            if (!name || !pLat || !pLon || km > 10) continue;
            var placeKey = name + "|" + Number(pLat).toFixed(4) + "|" + Number(pLon).toFixed(4);
            if (seen[placeKey]) continue; seen[placeKey] = true;
            result.push({ name: name, type: category, typeLabel: label(category), distance: km.toFixed(1) + " km", detail: props.street || props.district || props.city || "OpenStreetMap 地点", imageUrl: mapImage(pLat, pLon), tileUrls: mapTiles(pLat, pLon), mapUrl: "https://www.openstreetmap.org/?mlat=" + pLat + "&mlon=" + pLon + "#map=18/" + pLat + "/" + pLon });
          }
          result.sort(function(a,b) { return parseFloat(a.distance) - parseFloat(b.distance); });
          var state = { city: location.name + (location.admin1 ? " · " + location.admin1 : ""), cityInput: location.name, loading: false, empty: result.length === 0, error: "", places: result, active: category, categories: categoryTabs(category) };
          self.setData(state); wx.setStorageSync(CACHE_KEY, state);
        } catch (e) { self.fail("周边数据解析失败"); }
      },
      fail: function() { self.fail("周边服务暂时不可用，请稍后重试"); }
    });
  },
  openPlace: function(e) {
    var index = Number(datasetValue(e, "index")), item = this.data.places[index];
    if (!item) return;
    wx.setStorageSync(SELECTED_PLACE_KEY, { city: this.data.city, place: item });
    wx.navigateTo({ url: "/pages/detail/detail" });
  },
  fail: function(message) { this.setData({ loading: false, empty: this.data.places.length === 0, error: message }); }
});
