# UI Notification CODAP Plugin

A CODAP plugin that demonstrates the [`uiNotificationMonitor` plugin API](https://github.com/concord-consortium/codap/blob/main/v3/docs/plugin-api/ui-notifications.md). On startup it subscribes to **all** UI notifications (no event-type or target filters) and renders them as a live feed in the plugin window.

## What it does

- **Subscribe on startup.** Registers a single `uiNotificationMonitor` with CODAP using `clientId: "ui-notification-demo"` and no filters, so every UI event CODAP emits is delivered.
- **Render a live feed.** Each notice becomes a collapsible card, newest on top. The header shows the sequence number, event type, region, `target.testId`, `target.tourKey`, and a timestamp. Clicking the header expands the full JSON payload.
- **Color-coded by event type.** `click`, `appear`/`disappear`, `drag*`, `layoutChange`, `dialogChange`, and `rateLimited` each get a distinct left-border color.
- **Stop / Continue toggle.** Deletes the monitor (stop) or re-subscribes (continue). The current monitor id is shown in the status line.
- **Clear.** Empties the displayed list without touching the subscription.
- **Bounded history.** The feed keeps the most recent 200 notices.

See [`src/components/App.tsx`](src/components/App.tsx) for the subscribe/unsubscribe logic and the module-scoped listener guard that keeps React StrictMode / HMR from registering duplicate handlers.

## Development

### Getting Started
1. Clone this repository and `cd` into the new folder.
2. Install the dependencies `npm install`.
3. Run the development server `npm start`.
4. Open [localhost:8080](http://localhost:8080) (or use port 8081 if you are already using 8080). You should see a plugin with a heading of "UI Notification Monitor".

   It's ok if you see an error like `handleResponse: CODAP request timed out: ...`. This just means the plugin is running outside of CODAP, so it's not receiving responses to API requests, which is expected.

### Testing in CODAP

The plugin only does anything interesting when embedded in CODAP. Two ways to run it:

#### HTTPS — local plugin against deployed CODAP
1. Start the plugin with `npm run start:secure`. You need to first setup a local http certificate if you haven't done so: https://github.com/concord-consortium/codap/blob/main/v3/README.md#run-using-https
2. Run CODAP v2 or v3 with the `di` parameter:
    - v2: https://codap.concord.org/app/?di=https://localhost:8080/
    - v3: https://codap3.concord.org/?di=https://localhost:8080/

Note: `uiNotificationMonitor` is a v3-only API. Use v3 to see notices.

#### HTTP — everything local
1. Start plugin webserver `npm start` (it will be on 8080 by default).
2. Set up a local webserver running CODAP.
    - v2: Download the latest `build_[...].zip` file from https://codap.concord.org/releases/zips/. Extract the zip to a folder and run it with a local webserver. For example `npx httpserver -p 8081`.
    - v3: Check out the v3 source, install the dependencies, and start the dev server: https://github.com/concord-consortium/codap/blob/main/v3/README.md#initial-steps. The dev server normally chooses port 8081.
3. Open CODAP with the plugin embedded in it: http://localhost:8081/static/dg/en/cert/index.html?di=http://localhost:8080

### Tests

Jest unit tests:
```
npm test
```

Playwright end-to-end tests (verify the plugin works inside CODAP). Install browsers first:
```
npx playwright install
```
Then:
```
npm run test:playwright          # headless
npm run test:playwright:open     # headed, interactive
npx playwright show-report       # view last report
```

## References

- `uiNotificationMonitor` API docs: [codap/v3/docs/plugin-api/ui-notifications.md](https://github.com/concord-consortium/codap/blob/main/v3/docs/plugin-api/ui-notifications.md)
- CODAP Data Interactive Plugin API: https://github.com/concord-consortium/codap/wiki/CODAP-Data-Interactive-Plugin-API
- Jira: [CODAP-1232](https://concord-consortium.atlassian.net/browse/CODAP-1232)
