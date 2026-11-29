var SELECTED_KEY = "selected_news";

function decodeHtml(value) {
  var entities = {
    nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
    mdash: "—", ndash: "–", hellip: "……", middot: "·",
    ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", ensp: " ", emsp: " "
  };
  return String(value || "")
    .replace(/&#x([0-9a-f]+);/gi, function(_, code) { return String.fromCharCode(parseInt(code, 16)); })
    .replace(/&#(\d+);/g, function(_, code) { return String.fromCharCode(Number(code)); })
    .replace(/&([a-z]+);/gi, function(all, name) { return entities[name.toLowerCase()] || all; });
}

function extractParagraphs(html) {
  var source = String(html || "");
  var match = source.match(/var\s+contentdate\s*=\s*'([\s\S]*?)'\s*;/);
  if (!match) match = source.match(/var\s+contentdate\s*=\s*"([\s\S]*?)"\s*;/);
  if (!match) return [];
  var content = match[1].replace(/\\'/g, "'").replace(/\\"/g, '"');
  var paragraphs = [];
  content.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, function(_, paragraph) {
    var text = decodeHtml(paragraph.replace(/\[!--begin:htmlVideoCode--\][\s\S]*?\[!--end:htmlVideoCode--\]/g, "").replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
    if (text) paragraphs.push(text);
    return "";
  });
  return paragraphs;
}

Page({
  data: { story: {}, hasStory: false, speaking: false, contentLoading: false, contentError: "", paragraphs: [] },

  onLoad: function() {
    var story = wx.getStorageSync(SELECTED_KEY);
    if (story && story.title) {
      story.hasImage = !!story.imageUrl;
      this.setData({ story: story, hasStory: true, paragraphs: story.paragraphs || [] });
      if (!story.paragraphs || !story.paragraphs.length) this.loadContent(story);
    }
  },

  loadContent: function(story) {
    if (!story.url) return;
    var self = this;
    this.setData({ contentLoading: true, contentError: "" });
    wx.request({
      url: story.url,
      timeout: 15000,
      header: { "User-Agent": "Mozilla/5.0 Kalos/1.0" },
      success: function(res) {
        var paragraphs = extractParagraphs(res.data);
        if (!paragraphs.length) {
          self.setData({ contentLoading: false, contentError: "正文解析失败，当前显示新闻摘要" });
          return;
        }
        story.paragraphs = paragraphs;
        wx.setStorageSync(SELECTED_KEY, story);
        self.setData({ story: story, paragraphs: paragraphs, contentLoading: false, contentError: "" });
      },
      fail: function() {
        self.setData({ contentLoading: false, contentError: "正文加载失败，当前显示新闻摘要" });
      }
    });
  },

  goBack: function() {
    this.stopSpeech();
    wx.navigateBack({ delta: 1 });
  },

  toggleSpeech: function() {
    if (!this.data.hasStory) return;
    if (this.data.speaking) {
      this.stopSpeech();
      return;
    }
    var content = this.data.paragraphs.length ? this.data.paragraphs.join("。") : this.data.story.summary;
    var text = this.data.story.title + "。" + content;
    var self = this;
    wx.speakText({
      text: text,
      success: function() { self.setData({ speaking: true }); },
      fail: function() { wx.showToast({ title: "语音引擎尚未就绪" }); }
    });
  },

  stopSpeech: function() {
    if (typeof kalos !== "undefined" && wx.stopSpeaking) wx.stopSpeaking({});
    this.setData({ speaking: false });
  },

  onUnload: function() {
    this.stopSpeech();
  }
});
