var calendarLib = require("../../libs/lunar.js");
var Solar = calendarLib.Solar;

function pad(value) {
  return value < 10 ? "0" + value : "" + value;
}

function dateKey(year, month, day) {
  return year + "-" + pad(month) + "-" + pad(day);
}

function joinOrDefault(values, defaultText) {
  return values && values.length ? values.join(" · ") : defaultText;
}

function dayDetail(year, month, day) {
  var solar = Solar.fromYmd(year, month, day);
  var lunar = solar.getLunar();
  var festivals = [];
  festivals = festivals.concat(solar.getFestivals() || []);
  festivals = festivals.concat(solar.getOtherFestivals() || []);
  festivals = festivals.concat(lunar.getFestivals() || []);
  festivals = festivals.concat(lunar.getOtherFestivals() || []);
  if (lunar.getJieQi()) festivals.unshift(lunar.getJieQi());
  return {
    solarText: year + "年" + month + "月" + day + "日 星期" + solar.getWeekInChinese(),
    lunarText: "农历" + lunar.getMonthInChinese() + "月" + lunar.getDayInChinese(),
    ganZhi: lunar.getYearInGanZhi() + "年 " + lunar.getMonthInGanZhi() + "月 " + lunar.getDayInGanZhi() + "日",
    zodiacConstellation: "生肖" + lunar.getYearShengXiao() + " · " + solar.getXingZuo() + "座",
    festival: joinOrDefault(festivals, "无节日或节气"),
    yi: joinOrDefault(lunar.getDayYi(), "诸事不宜"),
    ji: joinOrDefault(lunar.getDayJi(), "无")
  };
}

function buildMonth(year, month, selectedDate) {
  var firstWeekday = new Date(year, month - 1, 1).getDay();
  var daysInMonth = new Date(year, month, 0).getDate();
  var today = new Date();
  var todayKey = dateKey(today.getFullYear(), today.getMonth() + 1, today.getDate());
  var cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  var cells = [];
  var i;
  for (i = 0; i < cellCount; i++) {
    var day = i - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) {
      cells.push({ valid: false, date: "blank-" + i, solarDay: "", lunarLabel: "", className: "", labelClass: "" });
      continue;
    }
    var key = dateKey(year, month, day);
    var solar = Solar.fromYmd(year, month, day);
    var lunar = solar.getLunar();
    var special = "";
    var solarFestivals = solar.getFestivals() || [];
    var lunarFestivals = lunar.getFestivals() || [];
    if (lunar.getJieQi()) special = lunar.getJieQi();
    else if (solarFestivals.length) special = solarFestivals[0];
    else if (lunarFestivals.length) special = lunarFestivals[0];
    var lunarLabel = special || (lunar.getDayInChinese() === "初一" ? lunar.getMonthInChinese() + "月" : lunar.getDayInChinese());
    var classes = [];
    if (i % 7 === 0 || i % 7 === 6) classes.push("weekend-day");
    if (key === todayKey) classes.push("today");
    if (key === selectedDate) classes.push("selected");
    cells.push({
      valid: true,
      date: key,
      solarDay: day,
      lunarLabel: lunarLabel,
      className: classes.join(" "),
      labelClass: special ? "special" : ""
    });
  }
  var weeks = [];
  for (i = 0; i < cellCount / 7; i++) weeks.push(cells.slice(i * 7, i * 7 + 7));
  var firstLunar = Solar.fromYmd(year, month, 1).getLunar();
  return {
    weeks: weeks,
    monthTitle: year + "年 " + month + "月",
    yearGanZhi: firstLunar.getYearInGanZhi(),
    zodiac: firstLunar.getYearShengXiao()
  };
}

Page({
  data: {
    year: 0,
    month: 0,
    selectedDate: "",
    monthTitle: "",
    yearGanZhi: "",
    zodiac: "",
    weeks: [],
    detail: {}
  },

  onLoad: function() {
    var now = new Date();
    this.showMonth(now.getFullYear(), now.getMonth() + 1, dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate()));
  },

  showMonth: function(year, month, selectedDate) {
    var monthData = buildMonth(year, month, selectedDate);
    var parts = selectedDate.split("-");
    this.setData({
      year: year,
      month: month,
      selectedDate: selectedDate,
      monthTitle: monthData.monthTitle,
      yearGanZhi: monthData.yearGanZhi,
      zodiac: monthData.zodiac,
      weeks: monthData.weeks,
      detail: dayDetail(Number(parts[0]), Number(parts[1]), Number(parts[2]))
    });
  },

  previousMonth: function() {
    var year = this.data.year;
    var month = this.data.month - 1;
    if (month < 1) { year--; month = 12; }
    this.showMonth(year, month, dateKey(year, month, 1));
  },

  previousYear: function() {
    var year = this.data.year - 1;
    this.showMonth(year, this.data.month, dateKey(year, this.data.month, 1));
  },

  nextMonth: function() {
    var year = this.data.year;
    var month = this.data.month + 1;
    if (month > 12) { year++; month = 1; }
    this.showMonth(year, month, dateKey(year, month, 1));
  },

  nextYear: function() {
    var year = this.data.year + 1;
    this.showMonth(year, this.data.month, dateKey(year, this.data.month, 1));
  },

  goToday: function() {
    var now = new Date();
    this.showMonth(now.getFullYear(), now.getMonth() + 1, dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate()));
  },

  selectDay: function(e) {
    var key = e.currentTarget.dataset["data-date"];
    if (!key || key.indexOf("blank-") === 0) return;
    var parts = key.split("-");
    this.showMonth(Number(parts[0]), Number(parts[1]), key);
  }
});
