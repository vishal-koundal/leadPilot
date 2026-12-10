chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === 'setCount') {
    chrome.action.setBadgeBackgroundColor({ color: '#247a4a' });
    chrome.action.setBadgeText({ text: String(message.count || '') });
  }
  if (message?.msg === 'Complete') {
    chrome.action.setBadgeBackgroundColor({ color: '#247a4a' });
    chrome.action.setBadgeText({ text: '✓' });
  }
});
