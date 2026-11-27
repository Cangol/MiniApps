var SELECTED_PLACE_KEY = "selected_nearby_place";

Page({
  data: { hasData: false, city: "", place: { tileUrls: [] } },
  onLoad: function() {
    var selected = wx.getStorageSync(SELECTED_PLACE_KEY);
    if (selected && selected.place) {
      selected.place.tileUrls = selected.place.tileUrls || [];
      this.setData({ hasData: true, city: selected.city, place: selected.place });
    }
  },
  goBack: function() { wx.navigateBack({ delta: 1 }); },
  copyLocation: function() {
    var place = this.data.place;
    if (!place || !place.name) return;
    wx.setClipboardData({ data: place.name + " " + place.detail, success: function() { wx.showToast({ title: "地点信息已复制" }); } });
  },
  copyMapLink: function() {
    var place = this.data.place;
    if (!place || !place.mapUrl) return;
    wx.setClipboardData({ data: place.mapUrl, success: function() { wx.showToast({ title: "地图链接已复制" }); } });
  }
});
