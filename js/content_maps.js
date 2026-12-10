(function () {
  "use strict";
  if (window.__ebl_maps_injected) return;
  window.__ebl_maps_injected = true;

  let leads = [];
  let running = false;
  let stopRequested = false;
  let csvDownloaded = false;

  function randomDelay(minMs, maxMs) {
    const ms = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
    return new Promise((r) => setTimeout(r, ms));
  }


  function qsa(root, sel) {
    return Array.from(root.querySelectorAll(sel));
  }

  function getFeed() {
    return document.querySelector('div[role="feed"]');
  }

  function getArticles(feed) {
    return Array.from(feed.querySelectorAll('div[role="article"]'));
  }

  function extractIdFromHref(href) {
    if (!href) return "";
    const m = href.match(/!1s([^!]+)!/);
    return m ? m[1] : href.split("?")[0];
  }

  function extractLatLng(href) {
    const m = href && href.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    return m ? { lat: m[1], lng: m[2] } : { lat: "", lng: "" };
  }

  function textParts(el) {
    if (!el) return [];
    return el.textContent
      .split("·")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function extractCardBasics(article) {
    const link = article.querySelector('a[href*="/maps/place/"]');
    const href = link ? link.getAttribute("href") : "";
    let name = "";
    if (link) {
      name = (link.getAttribute("aria-label") || "")
        .replace(/\s*·\s*Visited link\s*$/i, "")
        .trim();
    }
    if (!name) {
      const headline = article.querySelector('[class*="fontHeadlineSmall"]');
      if (headline) name = headline.textContent.trim();
    }

    const ratingImg = article.querySelector('span[role="img"][aria-label*="stars"]');
    let rating = "",
      reviews = "";
    if (ratingImg) {
      const lbl = ratingImg.getAttribute("aria-label") || "";
      const m = lbl.match(/([\d.]+)\s*stars?\s*([\d,]+)?\s*Reviews?/i);
      if (m) {
        rating = m[1] || "";
        reviews = (m[2] || "").replace(/,/g, "");
      }
    }

    const blocks = qsa(article, "div").filter((d) => /\bW4Efsd\b/.test(d.className));
    let category = "",
      addressLine = "",
      statusLine = "";
    if (blocks.length > 0) {
      const parts = textParts(blocks[0]);
      if (parts.length) {
        category = parts[0] || "";
        addressLine = parts[parts.length - 1] || "";
      }
    }
    if (blocks.length > 1) {
      statusLine = blocks[1].textContent.trim();
    }

    const { lat, lng } = extractLatLng(href);
    return {
      id: extractIdFromHref(href),
      name,
      href,
      lat,
      lng,
      rating,
      reviews,
      category,
      address: addressLine,
      status: statusLine,
    };
  }

  function waitFor(predicate, timeoutMs, intervalMs) {
    return new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        let val;
        try {
          val = predicate();
        } catch (e) {
          val = null;
        }
        if (val) {
          resolve(val);
          return;
        }
        if (Date.now() - start > timeoutMs) {
          resolve(null);
          return;
        }
        setTimeout(tick, intervalMs || 200);
      };
      tick();
    });
  }

  function extractDetail(main) {
    const addressBtn = main.querySelector('button[data-item-id="address"]');
    const address = addressBtn
      ? (addressBtn.getAttribute("aria-label") || "").replace(/^Address:\s*/i, "").trim()
      : "";

    const websiteA = main.querySelector('a[data-item-id="authority"]');
    const website = websiteA ? websiteA.getAttribute("href") || "" : "";

    const phoneBtn = main.querySelector('button[data-item-id^="phone:tel:"]');
    let phone = "";
    if (phoneBtn) {
      const did = phoneBtn.getAttribute("data-item-id") || "";
      phone = did.replace(/^phone:tel:/, "");
      if (!phone) {
        phone = (phoneBtn.getAttribute("aria-label") || "").replace(/^Phone:\s*/i, "").trim();
      }
    }

    const categoryBtn = main.querySelector('button[jsaction*=".category"]');
    const category = categoryBtn ? categoryBtn.textContent.trim() : "";

    const plusCodeBtn = main.querySelector('button[data-item-id="oloc"]');
    const plusCode = plusCodeBtn
      ? (plusCodeBtn.getAttribute("aria-label") || "").replace(/^Plus code:\s*/i, "").trim()
      : "";

    return { fullAddress: address, website, phone, detailCategory: category, plusCode };
  }

  async function openDetailAndExtract(article) {
    const link = article.querySelector('a[href*="/maps/place/"]');
    if (!link) return {};

    link.click();

    const main = await waitFor(() => {
      const m = document.querySelector('div[role="main"][aria-label]');
      return m && m.getAttribute("aria-label") ? m : null;
    }, 8000, 200);
    if (!main) return {};

    await waitFor(() => {
      return main.querySelector(
        'button[data-item-id="address"], a[data-item-id="authority"], button[data-item-id^="phone:tel:"]'
      )
        ? true
        : null;
    }, 4000, 150);

    const detail = extractDetail(main);

    const closeBtn = main.querySelector('button[aria-label="Close"]');
    if (closeBtn) {
      closeBtn.click();
    } else {
      window.history.back();
    }

    await waitFor(() => (getFeed() ? true : null), 4000, 150);
    return detail;
  }

  function sendCount() {
    try {
      chrome.runtime.sendMessage({ type: "setCount", count: leads.length });
    } catch (e) {
      /* popup may be closed, ignore */
    }
  }

  function buildCsv() {
    const headers = [
      "Name",
      "Category",
      "Rating",
      "Reviews",
      "Address",
      "Phone",
      "Website",
      "Status",
      "Latitude",
      "Longitude",
      "Plus Code",
      "Maps URL",
    ];
    const rows = leads.map((l) => [
      l.name,
      l.detailCategory || l.category,
      l.rating,
      l.reviews,
      l.fullAddress || l.address,
      l.phone,
      l.website,
      l.status,
      l.lat,
      l.lng,
      l.plusCode,
      l.href,
    ]);
    const esc = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    return [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  }

  function downloadCsv() {
    // A scrape can finish through either the Stop handler or the normal completion path.
    // Guard the download so one run can create only one CSV file.
    if (!leads.length || csvDownloaded) return;
    csvDownloaded = true;
    const csv = buildCsv();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", "easy_business_leads_" + Date.now() + ".csv");
    a.style.visibility = "hidden";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function scrollForMore(feed) {
    const beforeCount = getArticles(feed).length;
    const beforeHeight = feed.scrollHeight;
    feed.scrollTop = feed.scrollHeight;
    await new Promise((r) => setTimeout(r, 900));
    const afterCount = getArticles(feed).length;
    const afterHeight = feed.scrollHeight;
    return afterCount > beforeCount || afterHeight > beforeHeight;
  }

  async function run() {
    running = true;
    stopRequested = false;

    const feed = getFeed();
    if (!feed) {
      try {
        chrome.runtime.sendMessage({
          msg: "error",
          text: "No results panel found. Search a location on Google Maps first, then click Start.",
        });
      } catch (e) {}
      running = false;
      return;
    }

    const processed = new Set();
    let noGrowthStreak = 0;

    while (!stopRequested) {
      const articles = getArticles(feed);
      let madeProgress = false;

      for (const article of articles) {
        if (stopRequested) break;
        const basics = extractCardBasics(article);
        const key = basics.id || basics.href || basics.name;
        if (!key || processed.has(key)) continue;
        processed.add(key);
        madeProgress = true;

        article.scrollIntoView({ block: "center" });
        await new Promise((r) => setTimeout(r, 150));

        let detail = {};
        try {
          detail = await openDetailAndExtract(article);
        } catch (e) {
          detail = {};
        }

        const lead = Object.assign({}, basics, detail);
        leads.push(lead);
        sendCount();

        // Human-like pacing so this doesn't look like scripted automation to Google.
        if (!stopRequested) await randomDelay(300, 600);
      }

      if (stopRequested) break;

      const grew = await scrollForMore(feed);
      if (!madeProgress && !grew) {
        noGrowthStreak++;
      } else {
        noGrowthStreak = 0;
      }
      if (noGrowthStreak >= 3) break;
    }

    running = false;
    downloadCsv();
    try {
      chrome.runtime.sendMessage({ msg: "Complete", count: leads.length });
    } catch (e) {}
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.msg === "status") {
      sendResponse({
        ok: true,
        running,
        stopping: running && stopRequested,
        count: leads.length,
      });
      return;
    }
    if (message && message.msg === "start") {
      if (!running) {
        leads = [];
        csvDownloaded = false;
        run();
      }
      sendResponse({ ok: true });
      return;
    }
    if (message && message.msg === "stop") {
      // Let run() finish the current extraction and perform the single final download.
      stopRequested = true;
      sendResponse({ ok: true });
    }
  });
})();
