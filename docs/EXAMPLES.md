# Sprig JSON Examples and Format Reference

Sprig can export and import its documents as portable JSON. This page collects complete examples and the field reference for both mind maps and boards.

New fields are optional, and older files load with safe defaults. The same security and compatibility rules described at the end of this page apply to both formats.

## Mind map example

```json
{
  "layout": "Mind map",
  "connector": "orthogonal",
  "presentNotes": true,
  "root": {
    "uid": "root",
    "t": "Lantern Fest 2026",
    "rt": "<b>Lantern Fest</b> 2026",
    "color": 0,
    "symbol": "",
    "note": "<p>Planning hub for the 2026 lantern festival. See the <a href=\"https://example.com/brief\">event brief</a>.</p>",
    "style": {
      "fill": "#1e1b4b",
      "color": "#ffffff",
      "border": "#4338ca",
      "radius": 18,
      "fontSize": 20
    },
    "size": { "w": 260, "h": 76 },
    "c": [
      {
        "uid": "venue",
        "t": "Venue & Logistics",
        "color": 1,
        "symbol": "",
        "conn": "curved",
        "c": [
          {
            "uid": "venue-lighting",
            "t": "Power & lighting plan",
            "color": 1,
            "symbol": "",
            "c": []
          },
          {
            "uid": "venue-permit",
            "t": "Permit deadline",
            "color": 1,
            "symbol": "",
            "c": []
          }
        ]
      },
      {
        "uid": "program",
        "t": "Program & Lineup",
        "color": 2,
        "symbol": "",
        "c": [
          {
            "uid": "program-walk",
            "t": "Opening lantern walk",
            "color": 2,
            "symbol": "",
            "c": []
          },
          {
            "uid": "program-bands",
            "t": "Local bands",
            "color": 2,
            "symbol": "",
            "c": []
          }
        ]
      }
    ]
  },
  "links": [
    ["venue-lighting", "program-walk", "lights the route"],
    ["venue-permit", "program-bands", "required before booking"]
  ],
  "notes": [
    [640, 240, "Volunteer briefing at 17:00"]
  ],
  "floating": [
    {
      "uid": "floating-rain",
      "t": "Rain plan?",
      "color": 5,
      "symbol": "",
      "anchor": [560, 240, 1],
      "c": []
    }
  ],
  "zones": [
    {
      "id": "zone-1",
      "title": "Outdoor site",
      "x": -560,
      "y": -280,
      "w": 540,
      "h": 340,
      "fill": "#ffe8d6",
      "border": "#3366cc",
      "borderStyle": "solid",
      "opacity": 0.5
    }
  ]
}
```

### Mind map document fields

| Field | Type | Description |
|---|---|---|
| `layout` | string | Diagram structure: `Mind map`, `Logic chart`, or `Org chart`. Defaults to `Mind map`. |
| `connector` | string | Global connection style: `curved`, `straight`, or `orthogonal`. Defaults to `curved`. |
| `presentNotes` | boolean | Whether presentation notes are shown. Defaults to `true`. |
| `root` | object | Central topic and its descendants. |
| `links` | array | Relationships as `[fromUid, toUid, label?]` entries. |
| `notes` | array | Standalone text annotations as `[x, y, text]` entries. |
| `floating` | array | Independent topic trees outside `root`. |
| `zones` | array | Freeform non-structural rectangle areas. |

### Topic fields

| Field | Type | Description |
|---|---|---|
| `uid` | string | Unique topic identifier. Generated when missing or duplicated. |
| `t` | string | Plain text content, kept in sync with rich content and used for search, outline, labels, and fallbacks. Limited to 2000 characters. |
| `rt` | string, optional | Sanitized rich HTML, present only when the topic uses bold, italic, underline, or line breaks. Allowed tags: `b`, `i`, `u`, `br`. Attributes and other tags are removed; existing `strong`, `em`, and inline `span` styles are normalized. |
| `c` | array | Direct child topics. |
| `color` | number | Palette index from `0` to `5`. |
| `symbol` | string | Reserved symbol slot kept for compatibility. |
| `note` | string, optional | Sanitized rich HTML note. Allowed tags: `b`, `i`, `u`, `div`, `p`, `ul`, `ol`, `li`, `br`, `a`. Links allow only `http:`, `https:`, and `mailto:` targets and receive `target="_blank"` and `rel="noopener noreferrer"`. Script, style, iframe, object, embed, and similar dangerous elements are dropped with their contents. |
| `size` | object, optional | Custom minimum dimensions `{ "w": number, "h": number }`. Missing or invalid values mean automatic sizing. |
| `conn` | string, optional | Incoming connection override: `curved`, `straight`, or `orthogonal`. Applies to the edge from this topic's parent. Ignored for roots and floating roots. |
| `style` | object, optional | Per-topic overrides `{ fill, color, border, radius, fontSize }`. Any subset may be present; invalid values fall back to the depth-based hierarchy style. |
| `anchor` | array, optional | Floating topic anchor `[x, y, side]`. |
| `offsets` | object, optional | Manual position offsets keyed by layout name, as `[dx, dy]`. |

### Zone fields

| Field | Type | Description |
|---|---|---|
| `id` | string | Unique zone identifier. |
| `title` | string | Zone label. An empty title shows a placeholder. |
| `x`, `y` | number | Top-left corner in world coordinates. |
| `w`, `h` | number | Zone width and height. |
| `fill` | string | Background color. |
| `border` | string | Border color. |
| `borderStyle` | string | `solid`, `dashed`, or `dotted`. |
| `opacity` | number | Background opacity from `0.1` to `1`. |

Legacy zone entries with only `id`, `title`, `x`, and `y` are upgraded on load with `w: 360`, `h: 240`, fill `#ecebf8`, border `#a59dcc`, dashed border style, and `0.82` opacity. Old floating-topic `zone` references are ignored because zones no longer own topics.

## Board example

```json
{
  "boardId": "lantern-fest-planning",
  "title": "Lantern Fest 2026 - Planning",
  "spotlightEnabled": true,
  "chapterFilter": "All",
  "view": { "x": 0, "y": 0, "zoom": 1 },
  "nodes": [
    {
      "id": "sec-venue",
      "type": "section",
      "position": { "x": 0, "y": 0 },
      "data": {
        "title": "Venue & Logistics",
        "width": 570,
        "height": 530,
        "locked": false,
        "tags": ["Venue"]
      }
    },
    {
      "id": "p-maya",
      "type": "character",
      "position": { "x": 24, "y": 62 },
      "data": {
        "name": "Maya Chen",
        "badge": "Lead",
        "imageUrl": "https://example.com/maya.jpg",
        "imageFit": "fit",
        "notes": "Venue lead. Confirmed the riverside lawn, power access, and overnight security.",
        "expanded": true,
        "tags": ["Venue"]
      }
    },
    {
      "id": "n-permit",
      "type": "note",
      "position": { "x": 302, "y": 64 },
      "data": {
        "title": "Permit deadline",
        "badge": "To do",
        "text": "Submit the amplified sound permit by 15 May. Rain plan attached.",
        "color": "amber",
        "tags": ["Venue"]
      }
    },
    {
      "id": "t-roster",
      "type": "todo",
      "position": { "x": 302, "y": 236 },
      "data": {
        "title": "Volunteer roster",
        "tags": ["Venue"],
        "items": [
          { "id": "t1", "text": "Confirm 12 lantern guides", "done": true },
          { "id": "t2", "text": "Book first-aid cover for opening night", "done": false },
          { "id": "t3", "text": "Send final shift times", "done": false }
        ]
      }
    },
    {
      "id": "m-route",
      "type": "media",
      "position": { "x": 900, "y": 62 },
      "data": {
        "kind": "image",
        "url": "https://example.com/lantern-route.jpg",
        "title": "Lantern walk route",
        "notes": "Meet at the east gate at 19:30. Route map attached.",
        "imageFit": "fit",
        "tags": ["Program"]
      }
    },
    {
      "id": "n-run",
      "type": "note",
      "position": { "x": 624, "y": 306 },
      "data": {
        "title": "Opening night run sheet",
        "badge": "Run of show",
        "text": "18:00 Doors open\n18:30 Lantern walk\n19:15 Main stage welcome",
        "color": "blue",
        "tags": ["Program"]
      }
    },
    {
      "id": "s-star",
      "type": "stamp",
      "position": { "x": 1030, "y": 470 },
      "data": { "kind": "star", "color": "#fbbf24" }
    }
  ],
  "edges": [
    {
      "id": "e1",
      "source": "p-maya",
      "target": "n-permit",
      "data": {
        "label": "submits",
        "color": "#0ea5e9",
        "style": "solid",
        "route": "curved",
        "chapter": "Venue"
      }
    },
    {
      "id": "e2",
      "source": "n-permit",
      "target": "m-route",
      "data": {
        "label": "needs sign-off",
        "color": "#ef4444",
        "style": "dashed",
        "route": "curved",
        "chapter": "Venue"
      }
    }
  ],
  "slides": [
    {
      "id": "slide-1",
      "nodeIds": ["p-maya", "n-permit"],
      "slideNote": "Who owns the permit, and when is it due?",
      "presenterNote": "Ask Maya about the rain plan here."
    }
  ],
  "order": ["p-maya", ["n-permit", "t-roster"], "m-route", "n-run"]
}
```

### Board document fields

| Field | Type | Description |
|---|---|---|
| `boardId` | string | Stable board identifier. |
| `title` | string | Board title shown in the header. |
| `spotlightEnabled` | boolean | Whether spotlight dimming is on. Defaults to `true`. |
| `chapterFilter` | string | Active tag filter, or `All`. |
| `view` | object, optional | Saved camera `{ "x", "y", "zoom" }`. |
| `nodes` | array | Cards with `id`, `type`, `position`, and `data`. |
| `edges` | array | Connections with `id`, `source`, `target`, and `data`. |
| `slides` | array, optional | Presentation Studio slides: `id`, `nodeIds`, `slideNote`, `presenterNote`. |
| `order` | array, optional | Presentation order entries. Each entry is a card `id` or an array of card ids grouped on one step. |

### Node data fields

Every node's `data` may include `tags` (an array of short strings; the first tag is mirrored as `chapter` for compatibility), `revealOnPresent` (boolean), and `width` for non-section cards.

| `type` | Fields |
|---|---|
| `character` | `name`, `badge`, `imageUrl`, `imageFit` (`fit` or `square`), `notes` (rich HTML string), `expanded` |
| `note` | `title`, `badge`, `text` (rich HTML string), `color` (`amber`, `blue`, `green`, `rose`, `purple`, `slate`) |
| `media` | `kind` (`image` or `youtube`), `url`, `title`, `notes` (rich HTML string), `imageFit` |
| `todo` | `title`, `items` (`[{ id, text, done }]`) |
| `text` | `text` (rich HTML string) |
| `section` | `title`, `width`, `height`, `locked` |
| `stamp` | `kind` (for example `star`, `heart`, `sparkle`, `pin`, `alert`, `check`, `crown`, `tape`), `color` |

Notes:

- Board card rich text allows `b`, `strong`, `i`, `em`, `u`, `mark`, `ul`, `ol`, `li`, and `br`; all attributes are stripped.
- Images can be `http(s)` links or uploaded data URLs.
- Unsupported or missing node types, duplicate ids, and edges that reference missing cards are dropped on load.
- Importing a board replaces only the current board after confirmation.

### Edge fields

| Field | Type | Description |
|---|---|---|
| `label` | string | Text shown in the connection's pill label. |
| `color` | string | Hex color used for the line and label. Defaults to `#ef4444`. |
| `style` | string | `solid` or `dashed`. |
| `route` | string | `curved`, `straight`, or `orthogonal`. |
| `chapter` | string | Tag used for filtering and blur/reveal behavior. |

## Compatibility and safety notes

- Older mind map files without `connector`, `presentNotes`, `rt`, `size`, `conn`, `style`, rich notes, or full zone geometry load with safe defaults.
- Plain-text topics remain plain text. Documents without formatting produce no `rt` field.
- Topic and note HTML is sanitized on import and before rendering. Unknown elements are removed while safe text content is kept, except dangerous elements whose entire contents are discarded.
- Images, scripts, event handler attributes, inline styles, and embedded frames are not supported inside rich text.
- Mind map export creates a standalone `.json` file named after the central topic. Importing replaces the current autosave after confirmation and rejects invalid files without changing the map.
- Board JSON export includes the current view, cards, connections, and Presentation Studio slides. SVG export creates a fitted vector snapshot of the board; remote images and YouTube thumbnails still load from their URLs when the SVG is viewed.
