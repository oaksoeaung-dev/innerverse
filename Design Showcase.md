---
title: Design Showcase
aliases:
  - Style Guide
tags:
  - showcase
  - design/m3
status: Draft
priority: 2
published: false
created: 2026-12-02
reviewed: 2026-12-02T10:30
related: "[[02-Dec-26]]"
owners:
  - Design
  - Engineering
---

:HuPaintBoard: Every text style, icon and block Obsidian can render, in one place, to check the Material 3 palette, the Hugeicons set and the islands layout. Switch between **reading view** and **live preview**, and between light and dark theme, to see both palettes.

---

## :HuTextFont: Headings

# Heading 1
## Heading 2
### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6

## :HuTextFont: Inline text

Plain body text sits on the surface in on-surface. Text can be **bold**, *italic*, ***bold italic***, ~~struck through~~, `inline code`, and ==highlighted==.

Highlights in colour: ==🔴red== ==🟠orange== ==🟡yellow== ==🟢green== ==🔵blue== ==🟣purple==

HTML inline styles: <u>underlined</u>, H<sub>2</sub>O, E = mc<sup>2</sup>, <kbd>Ctrl</kbd> + <kbd>P</kbd>, and <mark>a mark element</mark>.

A comment follows this sentence %%you can only see this while editing%% and is hidden in reading view.

Escaped characters: \*not italic\*, \#not-a-tag, \[\[not a link\]\].

## :HuLink01: Links

- Internal link to a note: [[02-Dec-26]]
- Internal link with custom text: [[02-Dec-26|today's daily note]]
- Link to a heading in this note: [[#Callouts]]
- Link to a block in this note: [[#^key-paragraph]]
- Unresolved link (note doesn't exist yet): [[A note that does not exist]]
- External link: [Material 3 color roles](https://m3.material.io/styles/color/roles)
- Bare URL: https://hugeicons.com
- Email: <mailto:someone@example.com>

This paragraph has a block ID, so other notes can link straight to it. ^key-paragraph

## :HuTag01: Tags

#showcase #design/m3 #colour #nested/tag/deep

## :HuTask01: Lists

Unordered:

- First item
- Second item
  - Nested item
    - Deeper nested item
- Third item

Ordered:

1. Step one
2. Step two
   1. Sub-step a
   2. Sub-step b
3. Step three

Tasks:

- [ ] Open task
- [x] Completed task
- [ ] Task with a nested list
  - [x] Done subtask
  - [ ] Open subtask

## :HuQuote: Blockquotes

> A blockquote draws its bar in the light accent.
>
> > A nested quote sits inside it.
>
> — Someone quotable

## :HuIdea01: Callouts

> [!note]
> **note** uses primary.

> [!abstract] Abstract / summary / tldr
> Uses primary.

> [!info]
> **info** uses primary.

> [!todo]
> **todo** uses primary.

> [!question] Question / help / faq
> Uses secondary.

> [!example]
> **example** uses secondary.

> [!quote] Quote / cite
> Uses secondary.

> [!tip] Tip / hint
> Uses tertiary.

> [!important]
> **important** uses tertiary.

> [!success] Success / check / done
> Uses tertiary.

> [!warning] Warning / caution / attention
> Uses tertiary.

> [!failure] Failure / fail / missing
> Uses error.

> [!danger] Danger / error
> Uses error.

> [!bug]
> **bug** uses error.

> [!tip]- Folded callout (click to open)
> Hidden until opened.

> [!info]+ Foldable callout, open by default
> Click the title to fold it.

> [!question] Nested callouts
> > [!note] Inner callout
> > Content inside a callout inside a callout.

## :HuSourceCode: Code

Inline: run `npm install` and open `src/index.ts`.

```js
// JavaScript
const palette = { primary: '#4f5c90', secondary: '#365e9e' };
export function role(name) {
  return palette[name] ?? null;
}
```

```ts
// TypeScript
interface Role {
  name: string;
  tone: number;
}
const roles: Role[] = [{ name: 'primary', tone: 40 }];
```

```python
# Python
from dataclasses import dataclass

@dataclass
class Role:
    name: str
    tone: int = 40

print([Role("primary"), Role("error", 40)])
```

```css
/* CSS */
body.theme-light {
  --md-sys-color-primary: var(--md-ref-palette-primary-40);
}
.callout { border-radius: 10px; }
```

```html
<!-- HTML -->
<button class="mod-cta" aria-label="Save">Save</button>
```

```json
{
  "theme": "moonstone",
  "enabledCssSnippets": ["material-palette"],
  "showRibbon": false
}
```

```bash
# Shell
git add -A && git commit -m "Update palette"
echo "$HOME"
```

```sql
-- SQL
SELECT name, tone FROM roles WHERE tone >= 40 ORDER BY name;
```

```diff
- --icon-opacity: 0.85;
+ --icon-opacity: 1;
```

```
Plain code block with no language.
```

## :HuTable01: Tables

| Role      | Light tone | Dark tone |                         Used for |
| :-------- | :--------: | :-------: | -------------------------------: |
| Primary   |     40     |    80     |     Links, active icons, buttons |
| Secondary |     40     |    80     |              Selected navigation |
| Tertiary  |     40     |    80     | Tags, highlights, external links |
| Error     |     40     |    80     |              Destructive actions |
| Surface   |     98     |     6     |                      Backgrounds |

| Formatting in cells | Example |
| --- | --- |
| Bold and italic | **bold**, *italic* |
| Code | `--md-sys-color-primary` |
| Link | [[02-Dec-26\|daily note]] |
| Tag | #showcase |
| Highlight | ==marked== |

## :HuCalculator01: Math

Inline maths: $e^{i\pi} + 1 = 0$ and $\sum_{k=1}^{n} k = \frac{n(n+1)}{2}$.

$$
\begin{aligned}
L &= \frac{1}{2}\rho v^{2} S C_{L} \\
\nabla \cdot \mathbf{E} &= \frac{\rho}{\varepsilon_0}
\end{aligned}
$$

## :HuFlowchart01: Diagrams

```mermaid
flowchart LR
    A[Reference palette] --> B[System roles]
    B --> C{Light or dark?}
    C -->|Light| D[Tone 40]
    C -->|Dark| E[Tone 80]
    D --> F[Obsidian variables]
    E --> F
```

```mermaid
sequenceDiagram
    participant U as You
    participant O as Obsidian
    participant P as Hugeicons plugin
    U->>O: Open a note
    O->>P: Clone cached icon
    P-->>O: Hugeicons SVG
    O-->>U: Rendered page
```

## :HuBook02: Footnotes

Material 3 defines color roles[^roles], and Hugeicons ships a free stroke set[^icons]. Footnotes can also be inline.^[Like this one, written right where it's used.]

[^roles]: See https://m3.material.io/styles/color/roles
[^icons]: Over 6,000 icons under the MIT license.

## :HuSparkles: Icons in text

Iconize turns `:HuName:` into an inline Hugeicon: :HuStar: :HuFavourite: :HuRocket01: :HuFolder01: :HuCalendar03: :HuCheckmarkCircle02: :HuAlert02: :HuCodeSquare: :HuColorPicker: :HuImage01: :HuBookmark02: :HuSettings02:

## :HuBookmark02: Tab panels

````tabs
--- Overview
Tab Panels groups content into tabs. **Formatting**, `code` and [[02-Dec-26|links]] work inside.

--- Checklist
- [x] Palette
- [x] Icons
- [ ] Review in dark theme

--- Code
```css
.tab-panel-container { border: none; }
```
````

## :HuTable01: Base view

```base
views:
  - type: table
    name: Notes in this vault
    order:
      - file.name
      - file.mtime
```

## :HuSearch01: Search embed

```query
tag:#showcase
```

---

*End of showcase.* Horizontal rules (above) use the hairline border colour.
