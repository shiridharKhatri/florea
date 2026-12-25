---
name: FLOREA
description: A flower studio on warm ivory, with burgundy typography and a working bouquet preview.
colors:
  wine: "#551f2d"
  wine-hover: "#753246"
  green: "#304b3b"
  blush: "#ebcbc5"
  rose: "#c98f91"
  paper: "#f8f5ef"
  cream: "#f2ece2"
  line: "#551f2d30"
  prose: "#524442"
  detail: "#715e59"
  white: "#ffffff"
  focus: "#a75162"
typography:
  display:
    fontFamily: "Instrument, Georgia, serif"
    fontWeight: 400
    fontSize: "clamp(3.7rem,6.9vw,8rem)"
    lineHeight: 1
    letterSpacing: "-.026em"
  headline:
    fontFamily: "Instrument, Georgia, serif"
    fontWeight: 400
    fontSize: "clamp(3rem,5.5vw,6.8rem)"
    lineHeight: 1
    letterSpacing: "-.026em"
  title:
    fontFamily: "Instrument, Georgia, serif"
    fontWeight: 400
    fontSize: "clamp(1.7rem,2.45vw,3.5rem)"
    lineHeight: 1.1
    letterSpacing: "-.012em"
  body:
    fontFamily: "DM, Arial, sans-serif"
    fontSize: "clamp(15px,1.04vw,20px)"
    fontWeight: 400
    lineHeight: 1.62
  label:
    fontFamily: "DM, Arial, sans-serif"
    fontSize: ".91rem"
    fontWeight: 500
  navigation:
    fontFamily: "DM, Arial, sans-serif"
    fontSize: "clamp(14px,1.04vw,19px)"
    fontWeight: 500
rounded:
  square: "0px"
  pill: "100px"
  tools: "50px"
  circle: "50%"
spacing:
  row: "1rem"
  stack: "1.3rem"
  actions: "1.75rem"
  edge: "5.35vw"
  section: "clamp(54px,6.5vw,140px)"
components:
  button-primary:
    backgroundColor: "{colors.wine}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0 1.65rem"
  button-primary-hover:
    backgroundColor: "{colors.wine-hover}"
  text-link:
    textColor: "{colors.wine}"
    padding: "0 0 4px"
  field:
    textColor: "{colors.wine}"
    rounded: "{rounded.square}"
    padding: "12px 1px"
    width: "100%"
  navigation:
    textColor: "{colors.wine}"
    typography: "{typography.navigation}"
  choice-selected:
    textColor: "{colors.wine}"
    rounded: "{rounded.square}"
  quantity:
    textColor: "{colors.wine}"
    rounded: "{rounded.tools}"
  product-card:
    textColor: "{colors.wine}"
    rounded: "{rounded.square}"
  ticket:
    backgroundColor: "{colors.cream}"
    padding: "3vw"
---
# Design System: FLOREA

## Overview

**Creative North Star: "The Flower Portrait"**

An arrangement has room to show its silhouette, down to the ends of the ribbon. Deep burgundy lettering shares the warm ivory ground with the flowers.

At the workbench the bouquet stays in sight. Controls move closer together, fine rules separate the rows, and a plain sans serif keeps names, quantities and prices easy to compare.

**Key Characteristics:**
- Contained flower portraits with soft grounding shadows
- Upright serif titles in one colour, without italics or cursive lettering
- Flat paper surfaces with fine burgundy rules
- A visible preview beside or above the editing controls

## Colors

A dark wine red unifies type and actions across ivory, cream and lightly tinted backgrounds.

### Primary
- **Deep burgundy** carries headings, navigation, selected options and primary fills. The lighter wine shade appears on hover.

### Secondary
- **Botanical green** marks the active order stage and the notification strip.

### Tertiary
- **Blush** highlights selected text. **Rose** appears on the scrollbar. A stronger rose outlines keyboard focus.

### Neutral
- **Warm ivory** covers the page and drawers. **Cream** groups order details and editing controls.
- **Warm brown** carries paragraphs. A softer brown carries supporting details. Translucent burgundy separates rows. White labels sit on solid burgundy or green.

**The Selection Rule.** Pair a change of color with an underline on text choices or an outer ring on swatches.

## Typography

The locally loaded Instrument Serif uses the family name Instrument with Georgia as fallback. DM falls back to Arial for controls and reading text.

**The Upright Rule.** All lettering stands upright, including the message on the greeting card. Text has a job: no scroll cues, slide counters, step numbers or taglines that repeat the heading.

- **Display and headline** share tight spacing and single line height. The opening display fits both viewport dimensions and sets individual lines separately.
- **Title** allows more leading. Product names use a smaller range (1.5rem to 3rem).
- **Body** paragraphs stop at 62ch. Small supporting text uses a looser line height (1.55) at a smaller size (.84rem).
- **Labels and navigation** use medium weight. Selected text choices increase to 650.

**The Price Rule.** Keep product prices in tabular sans serif figures alongside the serif names.

## Layout

Center ordinary pages within 2100px. Use the shared outer inset and generous section spacing. Inside a section, use the row and stack gaps to keep related controls together.

The shop grid steps from four columns to three at 1000px and two at 760px. At the latter width, product details, editorial grids and ticket lines stack. At 650px, the main heading range contracts to 3–5rem.

The builder fills the space below the header. The stem library and ticket scroll independently beside the preview. At widths up to 940px or heights up to 570px, the controls share a tray below the preview. Short landscape screens place it beside the preview again.

## Elevation & Depth

A diffuse ellipse anchors the arrangement. The opening portrait adds a soft shadow (8px 21px 15px #552c291a). A dropdown casts a lighter shadow (0 14px 30px #38151815), while a dark translucent backdrop separates a dialog from the page.

**The Paper Rule.** Keep product cards flat and use a change of background to distinguish the image area from the details below.

## Shapes

Square edges define photographs, tickets, fields and drawers. Circles frame individual stem samples, color swatches and icon controls. Long rounded ends group quantity controls and distinguish primary actions.

## Components

### Actions
A burgundy pill pairs a white label with an up-right arrow. On hover it rises (2px) and the arrow moves diagonally (3px). At 650px and below the standard action has a minimum height of 48px. Secondary links have an underline that shortens on hover. Disabled buttons dim to 38% opacity.

### Navigation
Medium-weight links gain a fine underline from the left on hover. At 1000px and below the logo centers and the menu moves into a drawer with serif links.

### Fields and choices
Text fields use a single bottom rule and a burgundy caret. Give keyboard focus an offset outline (2px stroke, 4px offset). Keep sizes and categories as text choices. Leave a gap between a selected color and its outline.

### Product cards
A portrait area (aspect ratio .87) cycles through ivory, pink, sage and sand tints. The image enlarges and turns slightly on hover. Quick view also appears on keyboard focus and stays visible on devices without hover.

### Bouquet preview and ticket
Group view controls on ivory strips over the preview. Keep the purchase row outside the scrolling tray. On a printed ticket, hide navigation and interactive controls and start each order on its own page.

## Do's and Don'ts

### Do
- **Do** preserve the full flower silhouette in product portraits.
- **Do** keep prices and quantity controls close to the item they describe.
- **Do** remove CSS transitions and animations when reduced motion is requested.

### Don't
- **Don't** put a shadow around each catalog entry.
- **Don't** rely on hover alone to expose quick view.
- **Don't** use color alone to mark a selected size or swatch.
