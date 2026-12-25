# Scaffolding Blueprint

A planner that sits beside your chat with Claude. What you and Claude talk about is kept as a board of tickets and a page for every diagram, so you, and the next chat, can see where a project stands without reading back through the text.

It opens by itself in the Claude desktop app, in the side panel beside your chat, when a session starts in a project that has diagrams or tickets, and otherwise with the first one Claude makes. It is a private page only you can see. The button **Scaffolding Blueprint** above the message box (or `/scaffolding`) brings it back, and one setting of the mod turns off opening by itself.

**On the left.** The app lets only you move a panel: right-click its tab, then **Move to** and the left side, and it sits between your sessions and the chat, and stays there while you browse and test.

- **Projects** run down the left. Each has a board of six stages: Design, Ready, Building, Testing, Waiting and Done. Drag a card to move it.
- **Timeline** is the same tickets over time: when each was asked for, when it was being built and tested, and when it was done. Today, the last 7 days, or everything.
- **Builds** is what the AI models are building: each ticket being built or tested with a clock that counts, what is done and how long it took, and the agents and programs of your chats, running or ended. Claude writes none of it, so it costs nothing.
- **Decisions** gathers every decision waiting on you, from every ticket, on one page: press a choice, add as many messages as you like, and delete any of them. A ticket with a drawing linked to it shows that drawing in the same card, and when the drawing shows the choices themselves you press them there.
- **A diagram that asks you something can be answered on its page**: its choices and a box for your own words stand under the drawing, and the answer is kept on its ticket. One with no ticket gets one with your first answer.
- **Bubble** is everything in 3D: a glass ball for each project with its tickets inside. Turn it, zoom in, drag tickets about, and press one to fly inside it, where its details and decisions open.
- **Every ticket says what it needs**: what you asked for, what Claude recommends, each decision with its choices as buttons, your steps and Claude’s. A card that needs you carries a red badge with how much is left to decide and to do. What you press or write there, Claude reads at the end of the next turn.
- **Everything is linked.** A ticket opens on the board, the timeline, the decisions or in the bubble, and lists its diagrams and the tickets it goes with; a diagram lists its tickets and their other diagrams; a ticket’s number in a text opens it.
- **Everything Claude draws is a page**, listed in the round button at the bottom left: diagrams under one heading, cards and tables to read under another. Drawn again, it replaces the page and the earlier version stays behind it.
- **Diagrams in solid lines.** A flow, tree, stack of layers, bar chart or timeline opens on its page as a line drawing you can turn, move and zoom; press a part to read about it, or press Flat for the drawing as it was in the chat. It is drawn only on that page and only moves when you move it, so it stays light.
- **What's on the page** runs down the right: how many cards sit in each stage, what waits on you, the newest diagrams.
- **Open buttons.** A step you have to do carries a link straight to the page where you do it, on the server you are running or on staging. Press Open, try it, tick it off.
- **New project**, **New ticket page** and **Delete** a diagram are in the panel itself. Before a diagram is deleted you are asked whether to save a copy to your Downloads folder, a page that opens in any browser. A deleted diagram is only put aside, and Claude can bring it back.

There is no second Claude at work: the mod saves the pages as they are drawn and copies changes to the panel, so it adds nothing to your usage. If you also keep tickets in Notion, Jira, Asana or Linear, Claude updates those as well when they are connected.

Ask to change a diagram by voice or text: "change Payment to Billing in the order flow", "delete the last drawing".

## The skill that draws

Scaffolding Components comes with the mod: one install gives you both. It has Claude explain with decision cards, flows, trees, charts, timelines, boards and tables instead of walls of text, and a drawing that asks you something carries its own answer box, in the chat and on its page. It is in `skills/scaffolding-components`, eighteen recipes in `recipes.md`.

To have it used in every chat, add a line to `~/.claude/CLAUDE.md` such as "Always explain with the Scaffolding Components skill's visuals." To use the skill without the mod, copy that folder into `~/.claude/skills`.

## Install

At the prompt of a terminal session:

```
/plugin install scaffolding-blueprint --marketplace eyeofayo/scaffolding-blueprint
```

From a shell:

```
claude plugin install scaffolding-blueprint --marketplace eyeofayo/scaffolding-blueprint
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `eyeofayo/scaffolding-blueprint`, then Add plugin.

## On another computer

Open Scaffolding Blueprint from the Artifacts (or outputs) section of Claude on any computer signed in to the same Claude account, or from its link. It is the same page with the same tickets and diagrams, so there is nothing to install there. Install the mod only on the computer where Claude does the work: a second one starts a Blueprint of its own.

## Where things are kept

On your computer, in `~/.claude/scaffolding-drawings/<project>`: each diagram as an HTML file, the tickets in `board.json`. A copy is kept in the Artifacts panel page's own storage, on your Claude account and private to you, so the panel can show it. Where there is no Artifacts panel, the same page opens from a small server on your computer only, at an address with a secret that is new each time. A diagram runs in a sealed frame and cannot change anything itself.

It needs Node.js 18 or newer. Asking Claude to change the words of a diagram also needs Chrome, Edge or Chromium.

## Made with Scaffolding

Scaffolding Blueprint is drawn with Scaffolding Components, the skill that comes with it, and it wears one theme, Blueprint, by day and by night, from [Scaffolding](https://scaffolding.one), the app template by Eccco. The other themes are there. The skill draws in the chat, Scaffolding Blueprint keeps what it drew.

The solid drawings are made with Solidline (`live/window/solid/`, the same files as the skill), on its own small engine. A solid diagram has the full viewer's controls in a quiet row of icon buttons: set views (3/4, front, back, left, right, top, bottom), take apart, and behind the More button a slow turn, inside lines (edges hidden behind or inside parts, dashed), and a cut through X, Y or Z with a slider and Flip, its cut faces tinted and hatched.

CC BY-NC 4.0 with the additional permission in LICENSE.
