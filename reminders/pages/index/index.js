var STORAGE_KEY = "reminder_items";

function decorate(items, filter) {
  var pending = 0;
  var visible = [];
  for (var i = 0; i < items.length; i++) {
    items[i].doneClass = items[i].done ? "done" : "";
    items[i].statusText = items[i].done ? "恢复" : "完成";
    if (!items[i].done) pending++;
    if (filter === "all" || (filter === "done" && items[i].done) || (filter === "pending" && !items[i].done)) visible.push(items[i]);
  }
  return {
    items: items,
    visibleItems: visible,
    pending: pending,
    completed: items.length - pending,
    total: items.length,
    filter: filter,
    pendingFilterClass: filter === "pending" ? "active" : "",
    allFilterClass: filter === "all" ? "active" : "",
    doneFilterClass: filter === "done" ? "active" : "",
    emptyText: filter === "done" ? "还没有已完成事项" : (filter === "pending" ? "待办已清空" : "暂无提醒，先添加一条吧")
  };
}

Page({
  data: { titleInput: "", timeInput: "", items: [], visibleItems: [], pending: 0, completed: 0, total: 0, filter: "pending" },

  onLoad: function() {
    var saved = wx.getStorageSync(STORAGE_KEY) || [];
    this.setData(decorate(saved, "pending"));
  },

  onTitleInput: function(e) { this.setData({ titleInput: e.detail.value }); },
  onTimeInput: function(e) { this.setData({ timeInput: e.detail.value }); },

  addItem: function() {
    var title = (this.data.titleInput || "").replace(/^\s+|\s+$/g, "");
    if (!title) { wx.showToast({ title: "先写一件要做的事" }); return; }
    var items = this.data.items.slice(0);
    items.unshift({ id: String(new Date().getTime()), title: title, time: this.data.timeInput || "未设时间", done: false });
    wx.setStorageSync(STORAGE_KEY, items);
    var next = decorate(items, "pending");
    next.titleInput = "";
    next.timeInput = "";
    this.setData(next);
  },

  toggleItem: function(e) {
    var id = e.currentTarget.dataset["data-id"];
    var items = this.data.items.slice(0);
    for (var i = 0; i < items.length; i++) if (items[i].id === id) items[i].done = !items[i].done;
    wx.setStorageSync(STORAGE_KEY, items);
    this.setData(decorate(items, this.data.filter));
  },

  deleteItem: function(e) {
    var id = e.currentTarget.dataset["data-id"];
    var items = [];
    for (var i = 0; i < this.data.items.length; i++) if (this.data.items[i].id !== id) items.push(this.data.items[i]);
    wx.setStorageSync(STORAGE_KEY, items);
    this.setData(decorate(items, this.data.filter));
  },

  selectFilter: function(e) {
    var filter = e.currentTarget.dataset["data-filter"] || "pending";
    this.setData(decorate(this.data.items, filter));
  }
});
