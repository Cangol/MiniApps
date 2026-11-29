var CACHE_PREFIX = "news_cache_";
var SELECTED_KEY = "selected_news";
var CATEGORIES = [
  { key: "news", name: "要闻", title: "今日要闻", copy: "聚合国内重要新闻与热点事件。" },
  { key: "china", name: "国内", title: "国内新闻", copy: "关注中国各地发展与民生动态。" },
  { key: "world", name: "国际", title: "国际新闻", copy: "了解全球重要事件与国际观察。" },
  { key: "society", name: "社会", title: "社会新闻", copy: "聚焦公共事件与社会生活。" },
  { key: "tech", name: "科技", title: "科技新闻", copy: "追踪人工智能、航天与前沿创新。" },
  { key: "life", name: "生活", title: "生活资讯", copy: "提供健康、消费与实用生活信息。" }
];

function categoryState(active) {
  var result = [];
  for (var i = 0; i < CATEGORIES.length; i++) {
    var item = CATEGORIES[i];
    result.push({ key: item.key, name: item.name, activeClass: item.key === active ? "active" : "" });
  }
  return result;
}

function categoryInfo(key) {
  for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].key === key) return CATEGORIES[i];
  return CATEGORIES[0];
}

function parseJsonp(value) {
  var text = String(value || "");
  var start = text.indexOf("{");
  var end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("invalid jsonp");
  return JSON.parse(text.substring(start, end + 1));
}

function published(value) {
  var match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}:\d{2})/);
  return match ? Number(match[2]) + "月" + Number(match[3]) + "日 " + match[4] : "刚刚更新";
}

function clean(value) {
  return String(value || "暂无摘要").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
}

function excerpt(value, limit) {
  var result = clean(value);
  return result.length > limit ? result.substring(0, limit) + "…" : result;
}

function imageUrl(value) {
  var url = String(value || "").replace(/^\s+|\s+$/g, "");
  if (url.indexOf("//") === 0) return "https:" + url;
  return url.indexOf("https://") === 0 || url.indexOf("http://") === 0 ? url : "";
}

function datasetValue(event, key) {
  var target = event && event.currentTarget;
  var dataset = target && target.dataset ? target.dataset : {};
  return dataset[key] !== undefined ? dataset[key] : dataset["data-" + key];
}

function normalizeStories(stories) {
  for (var i = 0; i < stories.length; i++) {
    stories[i].imageUrl = imageUrl(stories[i].imageUrl);
    stories[i].hasImage = !!stories[i].imageUrl;
    stories[i].listTitle = stories[i].listTitle || excerpt(stories[i].title, 34);
    stories[i].listSummary = stories[i].listSummary || excerpt(stories[i].summary, 42);
  }
  return stories;
}

Page({
  data: {
    loading: false,
    error: "",
    stories: [],
    updatedAt: "",
    activeCategory: "news",
    categoryTitle: "今日要闻",
    categoryCopy: "聚合国内重要新闻与热点事件。",
    categories: categoryState("news")
  },

  onLoad: function() {
    this.loadCategory("news");
  },

  selectCategory: function(e) {
    var key = datasetValue(e, "key");
    if (!key || key === this.data.activeCategory) return;
    this.loadCategory(key);
  },

  loadCategory: function(key) {
    var info = categoryInfo(key);
    var cached = wx.getStorageSync(CACHE_PREFIX + key);
    this.setData({
      activeCategory: key,
      categoryTitle: info.title,
      categoryCopy: info.copy,
      categories: categoryState(key),
      stories: cached && cached.stories ? normalizeStories(cached.stories) : [],
      updatedAt: cached && cached.updatedAt ? cached.updatedAt : ""
    });
    this.refresh();
  },

  refresh: function() {
    this.setData({ loading: true, error: "" });
    var self = this;
    var key = this.data.activeCategory;
    wx.request({
      url: "https://news.cctv.com/2019/07/gaiban/cmsdatainterface/page/" + key + "_1.jsonp",
      timeout: 15000,
      header: { "User-Agent": "Mozilla/5.0 Kalos/1.0" },
      success: function(res) {
        try {
          var data = parseJsonp(res.data);
          var list = data.data && data.data.list ? data.data.list : [];
          var stories = [];
          for (var i = 0; i < list.length && stories.length < 14; i++) {
            var item = list[i];
            if (!item.title || !item.url) continue;
            var cover = imageUrl(item.image || item.image2 || item.image3);
            stories.push({
              id: item.id || key + "-" + i,
              title: clean(item.title),
              listTitle: excerpt(item.title, 34),
              imageUrl: cover,
              hasImage: !!cover,
              summary: clean(item.brief),
              listSummary: excerpt(item.brief, 42),
              source: "央视网",
              author: "央视网编辑部",
              published: published(item.focus_date),
              url: item.url,
              category: categoryInfo(key).name
            });
          }
          if (!stories.length) throw new Error("empty list");
          var state = {
            loading: false,
            error: "",
            stories: stories,
            updatedAt: new java.text.SimpleDateFormat("HH:mm").format(new java.util.Date())
          };
          self.setData(state);
          wx.setStorageSync(CACHE_PREFIX + key, state);
        } catch (e) {
          self.fail("新闻列表解析失败");
        }
      },
      fail: function() {
        self.fail(self.data.stories.length ? "网络不可用，当前显示上次更新内容" : "新闻加载失败，请检查网络后重试");
      }
    });
  },

  fail: function(message) {
    this.setData({ loading: false, error: message });
  },

  openStory: function(e) {
    var index = Number(datasetValue(e, "index"));
    var item = this.data.stories[index];
    if (!item) return;
    wx.setStorageSync(SELECTED_KEY, item);
    wx.navigateTo({ url: "/pages/detail/detail" });
  }
});
