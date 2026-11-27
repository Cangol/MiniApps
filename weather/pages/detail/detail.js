var SELECTED_DAY_KEY = "selected_weather_day";

function advice(day) {
  if (day.rain !== "—" && Number(day.rain) >= 60) return "降水概率较高，出行建议携带雨具并注意路面湿滑。";
  if (day.max >= 32) return "午后气温较高，注意防晒补水，尽量避免长时间暴晒。";
  if (day.min <= 5) return "早晚温度较低，建议增加衣物并关注车辆低温状态。";
  return "温度较为舒适，出发前仍建议查看实时天气与道路情况。";
}

Page({
  data: { hasData: false, city: "", updatedAt: "", day: {}, advice: "" },
  onLoad: function() {
    var selected = wx.getStorageSync(SELECTED_DAY_KEY);
    if (selected && selected.day) this.setData({ hasData: true, city: selected.city, updatedAt: selected.updatedAt, day: selected.day, rainText: selected.day.rain === "—" ? "暂无" : selected.day.rain + "%", advice: advice(selected.day) });
  },
  goBack: function() { wx.navigateBack({ delta: 1 }); }
});
