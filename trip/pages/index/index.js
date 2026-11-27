var HISTORY_KEY = "trip_history";
function body(data) { return typeof data === "string" ? JSON.parse(data) : data; }
function historyState(items, activeIndex) {
  for (var i = 0; i < items.length; i++) items[i].activeClass = i === activeIndex ? "active" : "";
  return items;
}

Page({
  data: { start: "上海", end: "苏州", loading: false, error: "", hasRoute: false, route: {}, history: [], activeHistory: -1 },
  onLoad: function() { this.setData({ history: historyState(wx.getStorageSync(HISTORY_KEY) || [], -1) }); },
  onStartInput: function(e) { this.setData({ start: e.detail.value }); },
  onEndInput: function(e) { this.setData({ end: e.detail.value }); },
  swap: function() { this.setData({ start: this.data.end, end: this.data.start }); },
  useHistory: function(e) {
    var index = Number(e.currentTarget.dataset["data-index"]);
    var item = this.data.history[index];
    if (item) this.setData({ start: item.start, end: item.end, history: historyState(this.data.history, index), activeHistory: index });
  },
  plan: function() {
    var start = (this.data.start || "").replace(/^\s+|\s+$/g, "");
    var end = (this.data.end || "").replace(/^\s+|\s+$/g, "");
    if (!start || !end) { wx.showToast({ title: "请填写出发地和目的地" }); return; }
    this.setData({ loading: true, error: "", hasRoute: false });
    var self = this;
    setTimeout(function() { self.geocode(start, function(from) { self.geocode(end, function(to) { self.route(start, end, from, to); }); }); }, 20);
  },
  geocode: function(name, success) {
    var self = this;
    wx.request({
      url: "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(name) + "&count=1&language=zh&format=json",
      timeout: 15000,
      success: function(res) {
        try {
          var data = body(res.data);
          if (!data.results || !data.results.length) throw new Error("未找到“" + name + "”");
          success(data.results[0]);
        } catch (e) { self.setData({ loading: false, error: e.message }); }
      },
      fail: function() { self.setData({ loading: false, error: "地点查询失败，请检查网络" }); }
    });
  },
  route: function(start, end, from, to) {
    var self = this;
    var url = "https://router.project-osrm.org/route/v1/driving/" + from.longitude + "," + from.latitude + ";" + to.longitude + "," + to.latitude + "?overview=false&steps=false";
    wx.request({
      url: url, timeout: 20000,
      success: function(res) {
        try {
          var data = body(res.data);
          if (data.code !== "Ok" || !data.routes || !data.routes.length) throw new Error("未找到可行驶路线");
          var route = data.routes[0];
          var minutes = Math.round(route.duration / 60);
          var result = {
            start: from.name + (from.admin1 ? " · " + from.admin1 : ""),
            end: to.name + (to.admin1 ? " · " + to.admin1 : ""),
            distance: (route.distance / 1000).toFixed(1),
            duration: minutes >= 60 ? Math.floor(minutes / 60) + "小时" + (minutes % 60) + "分" : minutes + "分钟",
            plannedAt: new java.text.SimpleDateFormat("MM-dd HH:mm").format(new java.util.Date())
          };
          var history = wx.getStorageSync(HISTORY_KEY) || [];
          history.unshift({ start: start, end: end, summary: result.distance + " km" });
          if (history.length > 5) history = history.slice(0, 5);
          wx.setStorageSync(HISTORY_KEY, history);
          self.setData({ loading: false, error: "", hasRoute: true, route: result, history: historyState(history, 0), activeHistory: 0 });
        } catch (e) { self.setData({ loading: false, error: "路线计算失败：" + e.message }); }
      },
      fail: function() { self.setData({ loading: false, error: "路线服务暂时不可用" }); }
    });
  }
});
