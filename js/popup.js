(() => {
  const $ = (id) => document.getElementById(id);
  const statusCard = document.querySelector('.status-card');
  let activeTabId = null;
  let isRunning = false;

  const isGoogleMaps = (url = '') => /^https?:\/\/(?:www\.)?google\.(?:com|co\.in|co\.uk|ca|com\.au)\/maps(?:[/?#]|$)/i.test(url) || /^https?:\/\/maps\.google\.(?:com|co\.in|co\.uk|ca|com\.au)\//i.test(url);

  function setStatus(kind, title, message) {
    statusCard.classList.remove('ready', 'error');
    if (kind) statusCard.classList.add(kind);
    $('statusTitle').textContent = title;
    $('statusText').textContent = message;
    $('statusDot').style.background = kind === 'ready' ? '#66e69b' : kind === 'error' ? '#ff8b7e' : '';
  }

  function checkTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      activeTabId = tab?.id ?? null;
      const onMaps = Boolean(tab && isGoogleMaps(tab.url));
      $('start').disabled = !onMaps || isRunning;
      $('openMaps').classList.toggle('recommended', !onMaps);
      if (onMaps) {
        setStatus('ready', 'Google Maps detected', 'Ready to collect businesses from the visible search results.');
        $('hint').textContent = 'Tip: search “Property dealers in Jalandhar”, then start collecting.';
      } else {
        setStatus('error', 'Google Maps required', 'This extension works only on Google Maps. Open Maps to continue.');
        $('hint').textContent = 'You are on another website. Click “Open Google Maps”, search for a category, then reopen this extension.';
      }
    });
  }

  function sendToActiveTab(message, onError) {
    if (!activeTabId) return onError?.();
    chrome.tabs.sendMessage(activeTabId, message, () => {
      if (chrome.runtime.lastError) onError?.();
    });
  }

  $('start').addEventListener('click', () => {
    if (!activeTabId || $('start').disabled) return;
    isRunning = true;
    $('start').hidden = true;
    $('stop').hidden = false;
    setStatus('ready', 'Collecting leads…', 'Keep this Google Maps tab open while results are collected.');
    $('hint').textContent = 'The CSV will download once collection finishes or you stop it.';
    sendToActiveTab({ msg: 'start' }, () => {
      isRunning = false;
      $('start').hidden = false;
      $('stop').hidden = true;
      $('start').disabled = true;
      setStatus('error', 'Could not start', 'Refresh Google Maps, run a search, and try again.');
    });
  });

  $('stop').addEventListener('click', () => {
    sendToActiveTab({ msg: 'stop' });
    $('stop').disabled = true;
    $('stop').textContent = 'Stopping…';
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'setCount') {
      $('statusTitle').textContent = `Collecting ${message.count} leads…`;
      $('statusText').textContent = 'Business details are being collected from Google Maps.';
    }
    if (message?.msg === 'Complete') {
      isRunning = false;
      $('start').hidden = false;
      $('stop').hidden = true;
      $('stop').disabled = false;
      $('stop').textContent = 'Stop grabbing leads';
      $('start').disabled = false;
      setStatus('ready', 'Collection complete', `${message.count || 0} leads collected. Your CSV download should be ready.`);
      $('hint').textContent = 'Run another Google Maps search to collect a new list.';
    }
    if (message?.msg === 'error') {
      isRunning = false;
      $('start').hidden = false;
      $('stop').hidden = true;
      checkTab();
      $('hint').textContent = message.text || 'No results found. Search on Google Maps first.';
    }
  });

  checkTab();
})();
