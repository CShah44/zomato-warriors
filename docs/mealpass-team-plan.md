# Swiggy MealPass: team plan for 4 people

**Deadline:** 22 Dec 2026 (Food for Thought 2.0 submission). Aim to submit by **12:00 on 22 Dec** to leave a buffer.
**Deliverables:** (1) a business case PDF of up to 5 slides, worth 70% of the score; (2) a prototype walkthrough video, worth 30%.

Each person owns one area outright. No two people edit the same file, slide or code module. The only points where work passes between people are the four hand-offs listed under **Hand-offs**. Until a hand-off arrives, everyone works from the agreed contract or from placeholders.

---

## Who owns what

| Person | Owns | Delivers |
|---|---|---|
| **A: Research** | Campus validation | Survey and interview results; **Slide 1: Campus Insight** |
| **B: Business case** | Strategy and the deck | **Slides 2, 4, 5** (Solution, Business Impact, Execution Plan); assembling the final PDF; submitting |
| **C: Frontend** | The web app UI | Prototype screens running on mock data; **Slide 3: User Journey** |
| **D: Backend + video** | Data, Swiggy MCP, demo | API and MCP integration; kitchen seed data; **the prototype video** |

---

## A: Research and validation

**Goal:** collect real campus evidence that judges can verify.

- [ ] Write a Google Form survey of 10 questions or fewer. Ask about monthly food spend, current meal source (mess, tiffin or ordering), satisfaction (1–5), how often students feel bored of their food, interest in MealPass (yes/maybe/no), and what they would pay per month.
- [ ] Get **50+ responses** by sharing it in hostel and class groups.
- [ ] Interview **3–5 tiffin, mess or caterer owners** about how they take orders today, how they get paid, how many customers they have, and whether they would join Swiggy. Take 2–3 photos if they agree.
- [ ] Pull out 3 headline numbers, such as "X% are bored of their mess" and "the median student spends ₹Y a month".
- [ ] Build **Slide 1: Campus Insight**: the problem, the 3 numbers, one quote from a student and one from an owner, and the sample size.

**Hands to B:** the headline numbers and the median price students would pay (hand-off 1).

---

## B: Business case and deck

**Goal:** a sharp 5-slide story, and the final submission.

- [ ] Create a **shared slide template** (fonts, colours, footer) on day 1 and send it to A and C.
- [ ] **Slide 2: Proposed Solution.** Cover the new kitchen category, the MealPass plans, picking a kitchen per day, swaps before a cutoff, and one payment split between kitchens.
- [ ] **Slide 4: Business Impact.** Work out unit economics: plan price, commission per meal, delivery cost when deliveries to one campus are grouped versus single orders, and revenue per subscriber per month. Add the impact on supply (new kitchens) and on retention. Use placeholder numbers until A's numbers arrive.
- [ ] **Slide 5: Execution Plan.** Pilot on 1 campus with 5–10 kitchens, 100 subscribers, for 4 weeks. Include estimated cost, dependencies, risks with mitigations, and success metrics (renewal rate, orders per subscriber, delivery cost per order).
- [ ] Assemble all 5 slides into a PDF, proofread it, and **submit** on the Tally form with the prototype video link. Use the same team name and team leader's email as at registration.

---

## C: Frontend (web app)

**Goal:** a clean, clickable app that shows the main user journey. It runs on mock data that follows the contract below.

- [ ] Set up the app (for example React with Vite) and a `mock/` folder whose JSON matches the **shared contract**.
- [ ] **Screen 1, Pick a plan:** 5 or 7 days a week; lunch, dinner or both; price per month.
- [ ] **Screen 2, Browse kitchens:** a list of tiffin centres, messes, caterers and restaurants with type, distance, rating and price.
- [ ] **Screen 3, Weekly calendar:** assign a kitchen to each day. This is the core of the idea, so make it look good.
- [ ] **Screen 4, Checkout:** one payment and a summary of the week.
- [ ] **Screen 5, Today:** a reminder card with a **Swap kitchen** button (show the cutoff time) and a rating once the meal is delivered.
- [ ] Put the API base URL in one config file, so switching from mock data to D's backend means changing one line.
- [ ] Build **Slide 3: User Journey** from your own screenshots.

---

## D: Backend, Swiggy MCP and the video

**Goal:** real data behind the app, and a strong demo video.

- [ ] Find out what the **Swiggy MCP** can do: restaurant search, menus, and placing an order (or simulating one). If a capability is missing, fake it behind the same endpoint.
- [ ] Create **seed data** for 6–10 tiffin centres, messes and caterers with weekly menus. These won't come from Swiggy because they aren't listed there yet.
- [ ] Build the API to the **shared contract**, for example Node/Express or Python/FastAPI. Restaurant kitchens come from the MCP; tiffin and mess kitchens come from the seed data.
- [ ] Simulate placing each day's order through the MCP for the demo.
- [ ] Deploy it somewhere reachable (Render, Railway or Vercel) and send C the URL (hand-off 2).
- [ ] Write the **video script** now: 2–3 minutes covering the problem in one line, then plan → calendar → swap → order placed via MCP.
- [ ] Record and edit the video once the app is joined up. Upload it as unlisted and send B the link (hand-off 4).

---

## Shared contract (agree this first, then don't change it)

C builds against this using mock JSON. D builds the API to return exactly this.

```text
Kitchen   { id, name, type: "tiffin"|"mess"|"caterer"|"restaurant",
            distanceKm, rating, pricePerMeal, source: "seed"|"swiggy_mcp" }
Menu      { kitchenId, days: [{ day: "Mon".."Sun", lunch: [items], dinner: [items] }] }
Plan      { id, daysPerWeek: 5|7, meals: "lunch"|"dinner"|"both", pricePerMonth }
Schedule  { weekStart, slots: [{ date, meal, kitchenId }] }
Order     { id, date, meal, kitchenId, status: "placed"|"out_for_delivery"|"delivered" }

GET  /kitchens                 -> Kitchen[]
GET  /kitchens/:id/menu        -> Menu
GET  /plans                    -> Plan[]
POST /subscriptions            { planId, schedule }      -> { subscriptionId }
PUT  /schedule/:date/:meal     { kitchenId }             -> Schedule   (swap; rejected after cutoff)
POST /orders/simulate          { date, meal }            -> Order      (goes through Swiggy MCP)
```

---

## Hand-offs and timeline

| When | Hand-off | From → To |
|---|---|---|
| 20 Dec, night | Shared contract agreed; slide template shared | Everyone; B → A, C |
| 21 Dec, 12:00 | (1) Survey headline numbers | A → B |
| 21 Dec, 18:00 | (2) Deployed backend URL | D → C |
| 21 Dec, 23:00 | (3) Slides 1 and 3 done in the template; app joined up | A, C → B; C → D |
| 22 Dec, 10:00 | (4) Final video link | D → B |
| 22 Dec, 12:00 | **Submit** | B |

**If something slips:** C keeps showing mock data and D records the video on it. B keeps the placeholder numbers and labels them "estimated". Nobody waits on anyone else.
