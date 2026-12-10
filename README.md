# LeadPilot — Google Maps Lead Exporter
<a href="https://www.buymeacoffee.com/iamvishall.choudhary" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" style="height: 60px !important;width: 217px !important;" ></a>

**Find leads. Grow business.**

LeadPilot is a lightweight, open-source Chrome extension that collects publicly displayed business details from a Google Maps search and exports them to a CSV file.

> **Google Maps only:** the content script is injected only on supported Google Maps pages. If the extension is opened on another website, it asks you to open Google Maps first.

[![GitHub stars](https://img.shields.io/github/stars/vishal-koundal/leadpilot?style=social)](https://github.com/vishal-koundal/leadpilot)

## Demo

https://github.com/user-attachments/assets/638c3def-0304-44e0-9871-7a52e996e246

## Screenshots

### LeadPilot Dashboard
![LeadPilot Dashboard](app-screenshots/home.png)

### Google Maps Lead Collection
![Google Maps](app-screenshots/google-maps.png)

### Lead Export
![CSV Export](app-screenshots/leads-export.png)

## Features

- Collect business name, category, rating, review count, address, phone, website, status, coordinates, Plus Code and Maps URL when those details are available.
- Export collected leads to one CSV file per run.
- Stop a run and download the leads collected so far.
- No account, API key, external backend or webhook required.
- Minimal permissions; the extension does not request access to all websites.

## Install in Chrome

1. Download this repository as a ZIP and extract it, or clone it:
   ```bash
   git clone https://github.com/vishal-koundal/leadpilot.git
   ```
2. Open `chrome://extensions` in Google Chrome.
3. Turn on **Developer mode**.
4. Click **Load unpacked**.
5. Select the extracted `leadpilot` project folder (the folder containing `manifest.json`).
6. Pin **LeadPilot** from the Extensions menu.

## How to use

1. Open [Google Maps](https://www.google.com/maps).
2. Search for a business category and location, for example **Property dealers in Jalandhar**.
3. Wait for the results list to load.
4. Click the **LeadPilot** extension icon.
5. If you are not on Google Maps, click **Open Google Maps** and repeat the search.
6. On Google Maps, click **Start grabbing leads**.
7. Keep the Maps tab open while the extension processes the results. Click **Stop grabbing leads** to stop early.
8. A CSV file downloads once the run finishes or is stopped.

## Development

This is a Manifest V3 extension using plain JavaScript and CSS. No build step is required.

- `manifest.json` — extension metadata and Google Maps-only content-script matches.
- `dashboard.html` — extension popup.
- `setup.html` — in-extension setup guide.
- `js/popup.js` — checks the active tab and starts/stops collection.
- `js/content_maps.js` — extracts business details from Google Maps result cards and detail panels.
- `background-wrapper.js` — updates the extension badge.

After changing files, open `chrome://extensions` and click **Reload** on the extension card.

## Privacy

The extension processes the Google Maps page in the browser and creates a CSV download. It does not send collected leads to a server. See [PRIVACY.md](PRIVACY.md).

## Responsible use

Use LeadPilot responsibly. Review Google's current terms and policies, respect applicable privacy and data-protection laws, and do not use collected information for spam, harassment, or unlawful profiling. Collection is best-effort: Google Maps page structure and the information available for each business can change.

## Support LeadPilot

If LeadPilot is useful to you, please **star this repository**, report bugs, suggest improvements, or contribute a pull request. You can also support ongoing development here:

☕ **[Buy me a coffee](https://buymeacoffee.com/iamvishall.choudhary)**

## License

The project license is in [LICENSE](LICENSE). Before publishing, replace the copyright-holder placeholder and confirm you have the rights to release all original code and assets included in this repository. Third-party libraries and assets retain their respective licenses.

## Links

- **GitHub:** https://github.com/vishal-koundal/leadpilot
- **Support:** https://buymeacoffee.com/iamvishall.choudhary

<a href="https://www.buymeacoffee.com/iamvishall.choudhary" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" style="height: 60px !important;width: 217px !important;" ></a>

