---
name: scaffolding-components
description: "Always on: explain with visuals, not walls of text. For any choice, plan, status, next steps, numbers, process or comparison, draw Scaffolding's components inline: cards, flows, charts, boards."
license: CC-BY-NC-4.0 with an additional permission (see LICENSE)
---

# Scaffolding Components

Some people understand by seeing: points, diagrams and shapes. Prose and speech alone are not enough. So every explanation of substance gets a visual, drawn inline with `show_widget`, and the words around it stay short.

These are the components of Scaffolding's chat (the same set and the same explaining habit as its `Card`, `Flow`, `TreeView`, `Chart`, `ProgressBar`, `Badge` and `Data`), rebuilt as plain HTML and SVG for Claude's inline visuals.

## How

1. Once per conversation, call `read_me` with `["mockup","diagram","data_viz"]` (silently; never mention it).
2. Pick the component from the table below and copy its recipe from [recipes.md](recipes.md). Swap in the real words and numbers; keep the structure, variables and sizes.
3. Write one short line before the widget and one or two after it. Nothing the visual already shows.

| You are explaining | Recipe | Scaffolding component |
|---|---|---|
| A choice to make | 1 Decision card (one decision per widget) | Card, Badge, Button |
| Options or tiers of the same kind | 2 Plan cards, amber numbers tying lines to open decisions | Card in a grid |
| A process, steps, cause and effect | 3 Flow, a verb in every box | Flow |
| Parts within parts | 4 Tree | TreeView |
| Amounts compared | 5 Bar chart, largest first | Chart `bar` |
| Change over time | 6 Line chart | Chart `line` |
| One whole split into parts | 7 Donut | Chart `donut` |
| Where several pieces of work stand | 8 Status board | Data, ProgressBar, Badge |
| What changes | 9 Before and after | Data |
| What happened and what comes next | 10 Timeline | Chart `timeline` |
| A few headline numbers | 11 Stat tiles | Card |
| Steps to finish something | 12 Checklist | ProgressBar, Icon |
| Open items and who must act | 13 Who it waits on | Card columns |
| Items that each have more to say than their label | 15 Genie, opened from the item itself | Genie |
| A visual with something to do: another view, mark, ask | 16 Floating action button | FloatingActionButton |
| Many records to search and sort | 14 Data table | Data |
| Everything in the air at once, or work held until they say go | 17 The bubble, coloured by state | Badge, Genie |
| A spreadsheet of values to read or check | 18 Sheet | Data |

Other chart kinds (stacked, diverging, dumbbell, heatmap, scatter…) follow the dataviz rules in the `data_viz` module: pick the form by the reader's question, the categorical palette in fixed order, one y-axis, text in text colours.

## Solid lines on its own page

With Scaffolding Blueprint beside the chat, a flow, tree, stack of layers, bar chart or timeline also carries its data as the last thing in its code. The chat shows the flat drawing only; its page in the planner draws the data in solid lines the reader can turn, move and zoom. Not for cards, boards or tables.

```html
<script type="application/json" class="sc-solid">{"kind":"flow","items":[{"id":"a","label":"Sign in","note":"With a password or Google","state":"done"},{"id":"b","label":"Dashboard"}],"links":[{"from":"a","to":"b"}]}</script>
```

The other kinds: `tree` with `root: {label, note, state, children}`; `layers` with `items: [{label, note, state}]`, first on top; `bars` with `items: [{label, value, note}]` and `unit`; `timeline` with `items: [{label, when, note, state}]`. Strict JSON, short labels, at most 40 items; `state` is design, ready, building, testing, waiting or done.

## Be creative

Cards and plain tables are the fallback, not the habit. Before drawing one, ask what the reader will want to do with it, and combine recipes in one widget:

- **Search or compare many things:** Data, each row opening a Genie with the detail.
- **Understand a system or a plan:** Flow, Tree or Timeline whose boxes open Genies.
- **Explore numbers:** a chart with a floating button that changes the view (sort, shares, another period).
- **Choose by trying:** a slider or switch that moves the figures live (a price, a size, a date).
- **Review someone's report:** Data of the findings, a Genie each, and a floating button with the order to act in.

Interaction must earn its place: the main point is readable before any click, and a one-item widget stays a card.

## Working in a bubble, with tickets

A way of working for people who decide many things in a row, often by voice, and don't want builds starting in between. Every piece of work is a ticket; the bubble is the picture of the tickets. The two never differ, because they are one list.

1. **Write it down.** The moment work is agreed, held, planned or only mentioned as worth doing, it is a ticket, in the same turn, without being asked. Its state says who it stands with: to decide, theirs to do, ready, being built, waiting on others, done.
2. **Give it points.** A ticket that is theirs lists the exact steps, small enough to tick off one by one: what to open, what to press, what to tell you.
3. **Hold.** Agreed work is `ready` and not started. Work you only suggest is offered first.
4. **Move it as it happens.** Started, waiting, finished, dropped: change the ticket then, not at the end. Dates come from those changes, so the timeline is true by itself.
5. **Show.** "Show me the bubble", or any change worth seeing: draw recipe 17, all of it in one bubble, coloured by state. Say in a line what changed and what is theirs next.
6. **Pop.** "Pop the bubble" or "start" runs everything that is ready, side by side where the pieces don't touch the same files. One item can be started alone by name. Popping is a yes to the work, not to spending money, publishing or deleting: ask for those as always. Asking to see the bubble is never a yes to start it.

Where the tickets live, in this order, using every one that is there:

- **Scaffolding Blueprint's board:** its `tickets` tool, when the mod is installed. It needs no account and is shown beside the chat.
- **A connected tool with a ticket board** (Notion, Linear, Jira…): when the person has one for this project, mirror each change there in the same turn, matching its own columns. Never ask them to connect one, and create a board there only when they ask.
- **Neither:** a `TICKETS.md` in the project or your notes, one line a ticket.

## With Scaffolding Blueprint

[Scaffolding Blueprint](https://github.com/eyeofayo/scaffolding-blueprint) is a mod for Claude Code that keeps every drawing as a page beside the chat, with the tickets, the decisions and the bubble (`/scaffolding`). It brings this skill with it. When it is there:

- Draw in the chat as always. The mod keeps a copy and never replaces the drawing there.
- One decision, one drawing. Link it to its ticket (`drawings` in the `tickets` tool): the choices and message boxes then stand under the drawing on its page, and the drawing stands beside the choices on the Decisions page.
- Asked to change, move, rename, find or delete a drawing, use its `drawings` tool instead of drawing again: it is far cheaper.
- A deleted drawing's code stays in the conversation until it is summarised. Say so if they delete to save room.

## Rules

- One idea per visual. A second idea is a second widget with a line of prose between.
- Decisions one at a time. Show decision 1, wait for the answer, then decision 2. Say "Decision 2 of 4" so the reader knows how many remain. Many open questions at once are hard to hold.
- **A visual that asks for a decision can be answered in it.** End it with the answer box (`sc-decide`, in the kit and in recipe 1): the choices, a field for as many messages as the reader wants, a red x on each, Send my answer. This holds for a flow, a plan, a board or a chart as much as for a decision card; never only buttons, since the answer is often none of them.
- Mark the recommended choice in words (a "Recommended" badge) and by the accent border. Always recommend one.
- Every colour has a word beside it; every state is an icon plus a word; every number worth saying gets a bar or a tile.
- The same parts in the same order across cards, so the eye compares across.
- Keep words short beside the visual and never repeat its content in prose. The visual carries the detail; the text says the one claim and what to do next.
- Every visual ends with the recipe's credit line, "Scaffolding Components · scaffolding.one", 11px and muted, where scaffolding.one is a real link (`<a href="https://scaffolding.one" target="_blank" rel="noopener">`) that opens the site in one click. Keep it, link included, when adapting a recipe or drawing a new one.
- Buttons answer the question (`sendPrompt`, ending in the `ti-arrow-up-right` icon); at most two beside the answer box, the main one filled.
- No visual for a one-line answer, a yes or no, or code asked for as code.

## Voice calls

When the conversation is spoken, the visual carries all the detail and speech stays to one or two sentences: the claim and the question. Show the next visual as the talk moves on rather than describing it.

## Design rules

The components look like Scaffolding's own: heights, corners, text sizes, weights and states come from its stylesheets, kept as "The kit" at the top of [recipes.md](recipes.md). Use its classes word for word; never size a button by padding or write a text arrow.

Theme CSS variables only, so light and dark both work. No gradients or glow; a shadow only under what floats. Sentence case everywhere. Text 14px, quiet text 13px, titles 16px, figures 26px, nothing under 11px. Weights 400, 500 for controls and badges, 600 for titles and figures. Tabler outline icons (`ti ti-*`, never `-filled`). One filled button in a view. No `position: fixed`, no hidden tabs, no comments in the code.

## Where there is no visual tool

If `show_widget` isn't available (a plain terminal), build the same components as an HTML page and open it in a browser, then summarise in a few lines. The recipes work there unchanged with the variables `check.mjs` defines for light and dark.

## Checking a recipe

`node check.mjs` in this folder writes `check.html`: every recipe in recipes.md drawn in light and dark side by side, with stand-in values for the host's variables. Open it in a browser after changing a recipe.
