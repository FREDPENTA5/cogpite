# Product design system

Signed-in screens only. The website has its own. References: Mercury for calm, Attio for tables.

## Type (Instrument Sans)
| Token | Size | Use |
|---|---|---|
| text-page | 22 | page titles |
| text-lead | 18 | the selected tender's name |
| text-title | 15 | section headings |
| text-body | 14 | rows, controls, running text |
| text-small | 13 | buyer, supporting lines |
| text-meta | 12 | column heads, badges |

Weight: 400 for text, 500 for names and controls, 600 for headings only. Nothing heavier.

## Layout
- Sidebar holds navigation. The top bar holds company and plan on the left, notifications and the account menu on the right.
- Lists of tenders are tables: TableHead, GroupLabel, TenderRow with `table`.
- Separate with 1px `line` borders. No shadows except on menus.
- Radius: rounded-control (6), rounded-tile (8), rounded-panel (10). Controls 36px, filters 32px.

## Colour
- ink for text and the one primary action. Everything else is white with a line border.
- brand (green) means it fits. urgent (red) means 3 days or less, an error, or unread.
- Kind colours appear only on kind icons.
- Say a thing once.
