# Issue 1150: focus mark of the short link button

This folder is a design record. This branch never merges.

- `index.html` is the prototype. Open it in a browser and press Tab to move to a live Edit link.
- `variant-a-link-band.png`, `variant-b-line-band.png` and `variant-c-roomy-pill.png` show one variant each.
- `screen.png` shows the whole sheet with the current mark in the first column.

Each column shows the Edit link of a `KeyValueList` setting row at rest, on hover, on keyboard focus
and pressed. The light theme is above the dark theme. The accent is the default accent. The rows are
real kit markup with the kit styles. The demo data is fabricated.

## Cause

The band is 1px thick now, so the band itself is not heavy. The band stands 2px off the hidden button
box. That box is 32px high and has a pill corner and no side room. So the band is 38px high around a
16px text line. It touches the letters at the sides and the value line above.

## Criteria

These criteria were set before the variants:

1. The mark is clear for the keyboard. The band has a contrast of at least 3:1 on each ground. The
   band is around the label and the chevron.
2. The mark is light for the eye. It uses the least ink. It does not touch the letters or the value
   line above.
3. The mark follows the kit focus rule: the kit band, a 6px corner, 4px of room at each side. Focus
   moves no word.
4. Each value is a kit token.

## Variants

| Variant | Band | Value line above | Right when | Cost |
| --- | --- | --- | --- | --- |
| Now | 38px high, pill | Touches the band | Not applicable | The defect of the issue |
| A. Link band | 38px high, 6px corner, 4px side room | Touches the band | The link button must take the plain-link rule with no new value | The band is as high as now, so it stays heavy |
| B. Line band | 22px high, 6px corner, 4px side room | 8px clear | The mark must look the same as the mark of a plain link | One more declaration, a negative band offset |
| C. Roomy pill | 38px high, pill, 8px side room | Touches the band | The link button must look like a button on focus | The largest mark of the three |

Variant A uses the three declarations of the plain-link rule on the link button. Variant B puts the
band 2px off the text line and not off the 32px box. Variant C keeps the pill and adds side room.

The label does not move in a variant. The 32px target does not change in a variant.

## Measured values

Chromium measured these values on the rendered page, 1440px wide, at a pixel ratio of 2.

- The band is `1px solid` in the ink colour in each variant. The variants change only the shape.
- Light theme: the band has 16.68:1 on the page ground. The lowest value on a kit ground is 14.10:1.
- Dark theme: the band has 15.79:1 on the page ground. The lowest value on a kit ground is 11.48:1.
- The kit floor is 3:1. Each variant is above the floor.
- A plain kit link in 13px text has a text box 17px high. Its band is thus 23px high, with the same
  corner. The band of variant B is 22px high.

## Recommendation

Variant B. It is the only variant that is clear of the value line. Its band is 22px high and not
38px, so it uses the least ink. It has the same shape as the band of a plain kit link. It uses only
kit tokens.

Variant A lost because its band keeps the full height and touches the value line. The corner changes,
but the weight does not. Variant C lost because it makes the mark larger, and the owner said that the
mark is heavy.

## Limits

- Only Chromium rendered the page. Firefox and Safari did not render it.
- The frames are narrow, so the setting row shows its stacked layout. The value line is above the
  Edit link in that layout.
- The hover, focus and pressed frames hold their state with a class that mirrors the kit selector.
  The first row of each frame is live.
- A link button changes only its ink colour on hover. On press it only scales to 98%. So the
  pressed frame looks almost the same as the hover frame.
- An accessibility scan found no violation on the sheet. It could not judge the contrast of the
  code blocks, because the kit code block has a gradient ground.
- The look scan reported only rules of the kit style sheet that the page holds but does not use.

## Kit rules

- Focus band: "Show the kit ring on visible focus, and keep a focused field's border." Guideline page
  State set, rule Focus rings.
- Band contrast: "Keep a focus indicator at least 3:1 against every ground it reaches." Guideline page
  Accessibility floor, rule Focus ring contrast.
- Corner and side room: a text link gets a 6px corner and 4px of room at each side inside the band,
  and focus moves no word. Reader page Foundations, section The focus ring.
- Link button shape: "Keep a row's Edit underlined." Guideline page Button labels, rule Match the
  shape to the task.
- Pill corner of a control: "Every control that a reader presses is a pill." Reader page Foundations,
  section Control corners. Variant B changes the corner of the link button only on keyboard focus.
  The link button has no visible box at rest.
