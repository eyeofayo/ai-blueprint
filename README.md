# Scaffolding Blueprint

A planner that sits beside your chat with Claude. What you and Claude talk about is kept as a board of tickets and a page for every diagram, so you, and the next chat, can see where a project stands without reading back through the text.

Press **Scaffolding Blueprint** above the message box (or type `/scaffolding`). It opens in the Claude desktop app's Artifacts panel, as a private page only you can see.

**Keep it in view.** Right-click its tab and choose **Move to new window** for a window of its own, or **Move to** and the left side to have it left of the chat. It stays there while you browse and test, and opening it again leaves it where you put it. Under **Window options** a window can also be kept on top.

- **Projects** run down the left. Each has a board of six stages: Design, Ready, Building, Testing, Waiting and Done. Drag a card to move it.
- **Every ticket says what it needs**: what you asked for, what Claude recommends, each decision with its choices as buttons, your steps and Claude’s. A card that needs you carries a red badge with how much is left to decide and to do. What you press or write there, Claude reads at the end of the next turn.
- **Everything Claude draws is a page**, listed in the round button at the bottom left: diagrams under one heading, cards and tables to read under another. Drawn again, it replaces the page and the earlier version stays behind it.
- **Diagrams in solid lines.** A flow, tree, stack of layers, bar chart or timeline opens on its page as a line drawing you can turn, move and zoom; press a part to read about it, or press Flat for the drawing as it was in the chat. It is drawn only on that page and only moves when you move it, so it stays light.
- **What's on the page** runs down the right: how many cards sit in each stage, what waits on you, the newest diagrams.
- **New project**, **New ticket page** and **Delete** a diagram are in the panel itself. A deleted diagram is only put aside, and Claude can bring it back.

There is no second Claude at work: the mod saves the pages as they are drawn and copies changes to the panel, so it adds nothing to your usage. If you also keep tickets in Notion, Jira, Asana or Linear, Claude updates those as well when they are connected.

Ask to change a diagram by voice or text: "change Payment to Billing in the order flow", "delete the last drawing".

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

## Where things are kept

On your computer, in `~/.claude/scaffolding-drawings/<project>`: each diagram as an HTML file, the tickets in `board.json`. A copy is kept in the Artifacts panel page's own storage, on your Claude account and private to you, so the panel can show it. Where there is no Artifacts panel, the same page opens from a small server on your computer only, at an address with a secret that is new each time. A diagram runs in a sealed frame and cannot change anything itself.

It needs Node.js 18 or newer. Asking Claude to change the words of a diagram also needs Chrome, Edge or Chromium.

## Made with Scaffolding

Scaffolding Blueprint is drawn with Scaffolding Components, the skill that has Claude explain with cards, flows, charts and boards instead of walls of text, and it wears one theme, Blueprint, by day and by night, from [Scaffolding](https://scaffolding.one), the app template by Eccco. The other themes are there. Use the two together: the skill draws in the chat, Scaffolding Blueprint keeps what it drew.

The solid drawings are made with Solidline (`live/window/solid/`, the same files as the skill), on its own small engine. A solid diagram has the full viewer's controls in a quiet row of icon buttons: set views (3/4, front, back, left, right, top, bottom), take apart, and behind the More button a slow turn, inside lines (edges hidden behind or inside parts, dashed), and a cut through X, Y or Z with a slider and Flip, its cut faces tinted and hatched.

CC BY-NC 4.0 with the additional permission in LICENSE.
