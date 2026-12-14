# Test plan

**System under test:** [celiacmap.org](https://celiacmap.org), a live map of gluten-free places in Uruguay and
Argentina. It is a static site (HTML, CSS, JavaScript, Leaflet) that reads its data from a public REST API.

**Why quality matters here:** people with celiac disease use it to decide where to eat. A wrong label is a health
risk, not a cosmetic defect.

## Rules for testing in production

1. **No write ever reaches the server.** Form requests are answered inside the browser with `page.route()`.
2. A safety net aborts any other write, and fails the test that tried it.
3. Analytics and the chat assistant (a paid API) are blocked. Map tiles are stubbed and Leaflet
   is served from `node_modules`, except in the test that checks those third parties.
4. API tests and k6 only use `GET`. k6 runs at most 5 virtual users for less than 1 minute.
5. No key is stored in this repo. The public browser key is read at runtime from the site itself.

## Critical flows and risks

| Flow                             | Main risk                                                 | Priority |
| -------------------------------- | --------------------------------------------------------- | -------- |
| Map load                         | Empty map, or a silent failure when the API is down       | High     |
| Safety label                     | A place shown as "100% gluten-free" when it is not        | High     |
| Place search                     | A listed place cannot be found (accents, typos)           | High     |
| City, category and label filters | Wrong places shown, or none without an explanation        | High     |
| Place details and shared links   | Wrong address or directions, dead links, markup injection | High     |
| Suggest a place                  | Lost submission, wrong payload, false confirmation, spam  | High     |
| Recommend or report a place      | Report sent to the wrong place, unwanted personal data    | High     |
| Public API                       | Unpublished or internal data exposed, contract changes    | High     |
| Small screens                    | Menu or place sheet unusable, sideways scroll             | Medium   |
| Ranking by country               | Places of the wrong country                               | Medium   |
| Language switch                  | Choice lost on reload                                     | Low      |
| Response time                    | Slow first load                                           | Medium   |

The map has no country filter. Country is covered by its city filter (one city per country), by the ranking's country
selector and by the API's country filter.

## What is automated

| Layer       | Tool                                              | Scope                                                          |
| ----------- | ------------------------------------------------- | -------------------------------------------------------------- |
| UI          | Playwright, desktop Chromium and Pixel 7 viewport | All the flows above                                            |
| API         | Playwright request context and Zod                | Status, schema, response time, filters, paging, access control |
| Performance | k6                                                | Home page and two public reads, p95 < 2 s, errors < 1%         |

**Test data.** Tests that check the integration compare the UI with the live data the page received, so they do not
depend on hard-coded places. Tests that need a specific state (empty list, API error, unknown label) use mocked data.

## What is not automated, and why

- **Real submissions, votes and the confirmation that they were stored:** they would change production data. They
  belong in a staging environment.
- **Chat assistant:** every message has a cost, and its answers are not deterministic.
- **"Near me":** worth adding next, with Playwright's geolocation emulation.
- **Firefox, Safari and real devices:** out of scope for this first version.
- **Load and stress tests:** not acceptable against a shared live service.

## Exit criteria

- Every test passes, apart from the expected failures documented in [BUGS.md](BUGS.md).
- The k6 thresholds are met.
- Each new bug has steps, evidence and a test that shows it.
