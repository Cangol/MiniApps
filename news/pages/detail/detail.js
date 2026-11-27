var SELECTED_KEY = "selected_news";

Page({
  data: { story: {}, hasStory: false, speaking: false },

  onLoad: function() {
    var story = wx.getStorageSync(SELECTED_KEY);
    if (story && story.title) {
      story.hasImage = !!story.imageUrl;
      this.setData({ story: story, hasStory: true });
    }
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
    var text = this.data.story.title + "。" + this.data.story.summary;
    var self = this;
    kalos.speakText({
      text: text,
      success: function() { self.setData({ speaking: true }); },
      fail: function() { wx.showToast({ title: "语音引擎尚未就绪" }); }
    });
  },

  stopSpeech: function() {
    kalos.stopSpeaking({});
    this.setData({ speaking: false });
  },

  onUnload: function() {
    this.stopSpeech();
  }
});
