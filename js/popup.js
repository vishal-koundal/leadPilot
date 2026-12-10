(() => {
  const $ = (id) => document.getElementById(id);
  const statusCard = document.querySelector('.status-card');
  let activeTabId = null;
  let onMaps = false;
  let isRunning = false;
  let stopping = false;

  const isGoogleMaps = (url = '') => /^https?:\/\/(?:www\.)?google\.(?:com|co\.in|co\.uk|ca|com\.au)\/maps(?:[/?#]|$)/i.test(url) || /^https?:\/\/maps\.google\.(?:com|co\.in|co\.uk|ca|com\.au)\//i.test(url);

  function setStatus(kind, title, message) {
    statusCard.classList.remove('ready', 'error');
    if (kind) statusCard.classList.add(kind);
    $('statusTitle').textContent = title;
    $('statusText').textContent = message;
    $('statusDot').style.background = kind === 'ready' ? '#66e69b' : kind === 'error' ? '#ff8b7e' : '';
  }

  function showIdle() {
    isRunning = false;
    stopping = false;
    $('openMaps').hidden = onMaps;
    $('start').hidden = false;
    $('start').disabled = !onMaps;
    $('stop').hidden = true;
    $('stop').disabled = false;
    $('stop').textContent = 'Stop grabbing leads';
    if (onMaps) {
      setStatus('ready', 'Google Maps detected', 'Ready to collect businesses from the visible search results.');
      $('hint').textContent = 'Tip: search “Property dealers in Jalandhar”, then start collecting.';
    } else {
      setStatus('error', 'Google Maps required', 'This extension works only on Google Maps. Open Maps to continue.');
      $('hint').textContent = 'You are on another website. Click “Open Google Maps”, search for a category, then reopen this extension.';
    }
  }

  function showRunning(count) {
    isRunning = true;
    $('openMaps').hidden = true;
    $('start').hidden = true;
    $('start').disabled = true;
    $('stop').hidden = false;
    if (!stopping) {
      $('stop').disabled = false;
      $('stop').textContent = 'Stop grabbing leads';
    }
    const title = typeof count === 'number' ? `Collecting ${count} leads…` : 'Collecting leads…';
    setStatus('ready', title, 'Business details are being collected from Google Maps.');
    $('hint').textContent = 'The CSV will download once collection finishes or you stop it.';
  }

  function checkTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      activeTabId = tab?.id ?? null;
      onMaps = Boolean(tab && isGoogleMaps(tab.url));
      $('openMaps').hidden = onMaps;
      if (!onMaps || !activeTabId) {
        showIdle();
        return;
      }
      chrome.tabs.sendMessage(activeTabId, { msg: 'status' }, (response) => {
        if (chrome.runtime.lastError || !response?.running) {
          if (!isRunning) showIdle();
          return;
        }
        stopping = Boolean(response.stopping);
        if (stopping) {
          $('stop').disabled = true;
          $('stop').textContent = 'Stopping…';
        }
        showRunning(response.count);
      });
    });
  }

  function sendToActiveTab(message, onError, attempt = 0) {
    if (!activeTabId) return onError?.();
    chrome.tabs.sendMessage(activeTabId, message, () => {
      const err = chrome.runtime.lastError?.message || '';
      if (!err) return;
      const noListener = /Receiving end does not exist|Could not establish connection/i.test(err);
      if (noListener && attempt === 0) {
        chrome.scripting.executeScript(
          { target: { tabId: activeTabId }, files: ['js/content_maps.js'] },
          () => {
            if (chrome.runtime.lastError) return onError?.();
            sendToActiveTab(message, onError, 1);
          }
        );
        return;
      }
      if (/message port closed/i.test(err)) return;
      onError?.();
    });
  }

  $('start').addEventListener('click', () => {
    if (!activeTabId || $('start').disabled) return;
    showRunning();
    sendToActiveTab({ msg: 'start' }, () => {
      isRunning = false;
      stopping = false;
      $('start').hidden = false;
      $('stop').hidden = true;
      $('start').disabled = !onMaps;
      $('openMaps').hidden = onMaps;
      setStatus('error', 'Could not start', 'Refresh Google Maps, run a search, and try again.');
      $('hint').textContent = 'Stay on this Maps search, then click Start again.';
    });
  });

  $('stop').addEventListener('click', () => {
    if (!isRunning || stopping) return;
    stopping = true;
    $('stop').disabled = true;
    $('stop').textContent = 'Stopping…';
    sendToActiveTab({ msg: 'stop' });
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'setCount') {
      showRunning(message.count);
    }
    if (message?.msg === 'Complete') {
      showIdle();
      setStatus('ready', 'Collection complete', `${message.count || 0} leads collected. Your CSV download should be ready.`);
      $('hint').textContent = 'Run another Google Maps search to collect a new list.';
    }
    if (message?.msg === 'error') {
      isRunning = false;
      stopping = false;
      $('start').hidden = false;
      $('stop').hidden = true;
      $('start').disabled = !onMaps;
      $('openMaps').hidden = onMaps;
      setStatus('error', 'Could not collect', message.text || 'No results found. Search on Google Maps first.');
      $('hint').textContent = message.text || 'No results found. Search on Google Maps first.';
    }
  });

  checkTab();
})();
