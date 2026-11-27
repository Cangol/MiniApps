var CLOCKS = [
  { city: "北京", zone: "Asia/Shanghai", flag: "🇨🇳" },
  { city: "东京", zone: "Asia/Tokyo", flag: "🇯🇵" },
  { city: "迪拜", zone: "Asia/Dubai", flag: "🇦🇪" },
  { city: "伦敦", zone: "Europe/London", flag: "🇬🇧" },
  { city: "纽约", zone: "America/New_York", flag: "🇺🇸" },
  { city: "洛杉矶", zone: "America/Los_Angeles", flag: "🇺🇸" },
  { city: "悉尼", zone: "Australia/Sydney", flag: "🇦🇺" },
  { city: "巴黎", zone: "Europe/Paris", flag: "🇫🇷" }
];

function text(value) { return String(value); }
function clockHands(now) {
  var second = now.getSecond();
  var minute = now.getMinute();
  var hour = now.getHour() % 12;
  return [
    { kind: "hour-hand", deg: hour * 30 + minute * 0.5 },
    { kind: "minute-hand", deg: minute * 6 + second * 0.1 },
    { kind: "second-hand", deg: second * 6 }
  ];
}

function buildTicks() {
  var ticks = [];
  for (var i = 0; i < 12; i++) ticks.push({ className: "tick-" + i });
  return ticks;
}

Page({
  data: { clocks: [], localDate: "", localTime: "", localZone: "", ticks: buildTicks(), hands: [] },

  onLoad: function() {
    this.startClock();
  },

  onShow: function() {
    this.startClock();
  },

  onHide: function() {
    this.stopClock();
  },

  onUnload: function() {
    this.stopClock();
  },

  startClock: function() {
    if (this.timer) return;
    this.updateClocks();
    var self = this;
    this.timer = setInterval(function() { self.updateClocks(); }, 1000);
  },

  stopClock: function() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  },

  updateClocks: function() {
    var localZone = java.time.ZoneId.systemDefault();
    var localNow = java.time.ZonedDateTime.now(localZone);
    var today = localNow.toLocalDate();
    var localTimeFormat = java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss");
    var cityTimeFormat = java.time.format.DateTimeFormatter.ofPattern("HH:mm");
    var dateFormat = java.time.format.DateTimeFormatter.ofPattern("M月d日 EEEE", java.util.Locale.CHINA);
    var result = [];
    for (var i = 0; i < CLOCKS.length; i++) {
      var item = CLOCKS[i];
      var now = java.time.ZonedDateTime.now(java.time.ZoneId.of(item.zone));
      var delta = now.toLocalDate().toEpochDay() - today.toEpochDay();
      var dayText = delta === 0 ? "今天" : (delta === 1 ? "明天" : (delta === -1 ? "昨天" : text(now.format(dateFormat))));
      var seconds = now.getOffset().getTotalSeconds();
      var sign = seconds >= 0 ? "+" : "-";
      var absolute = Math.abs(seconds);
      var offset = "UTC" + sign + Math.floor(absolute / 3600) + (absolute % 3600 ? ":30" : "");
      result.push({
        city: item.city,
        flag: item.flag,
        time: text(now.format(cityTimeFormat)),
        date: dayText,
        offset: offset,
        hourDeg: now.getHour() % 12 * 30 + now.getMinute() * 0.5,
        minuteDeg: now.getMinute() * 6 + now.getSecond() * 0.1,
        secondDeg: now.getSecond() * 6
      });
    }
    this.setData({
      clocks: result,
      localDate: text(localNow.format(dateFormat)),
      localTime: text(localNow.format(localTimeFormat)),
      localZone: text(localZone.getId()),
      hands: clockHands(localNow)
    });
  }
});
