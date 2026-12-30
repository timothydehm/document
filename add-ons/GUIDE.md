# Making an add-on for Document

Document is a 2D drafting tool for landscape plans. An add-on is **one JavaScript file** that adds materials and typed commands to it.

If you are an AI writing an add-on: reply with one file, in one code block, and nothing the person has to install. Follow this page exactly. There is nothing else to import or call.

## The one idea

**Say what things are. The tool decides how they look.**

You return shapes and say what each one is, such as `Parking stall` or `Gravel`. The tool gives them their line weight, hatch, label, row in the table, quantity, price, undo, printing and DXF. You cannot set colors, line weights or text sizes, and you do not need to.

## The file

```js
addon({
  name: 'Parking',            // required, 40 letters at most
  by: 'Your name',
  about: 'One plain sentence about what it does.',
  materials: [ /* see below */ ],
  commands: [ /* see below */ ]
});
```

Call `addon` once. Leave out `materials` or `commands` if there are none.

## Units and directions

- Every number is in **feet**. Six inches is `0.5`. Sizes may also be text: `"4\""` or `"2'-6\""`.
- For a command, `[0, 0]` is the first place the person clicks. **x** runs toward their second click. **y** runs to the right of that direction.

## Materials

```js
{ name: 'Bike rack', is: 'object', made_of: 'Steel', price: 350, height: 3,
  drawing: [{ line: [[-1.5, 0], [1.5, 0]] }, { circle: [0, 0, 0.25] }] }
```

| Field | What it is |
| --- | --- |
| `name` | Required. A plain, general name, as it should print on a drawing |
| `is` | Required. `surface` (paving, beds), `line` (walls, fences, curbs), `object` (furniture, stalls) or `plant` |
| `made_of` | The material, such as `Concrete`, `Wood`, `Steel`. For a surface it can be a build-up: `4" concrete over 4" base` |
| `hatch` | For a surface or a wall. One of the names under Hatches |
| `width`, `height` | A line's width or an object's height. For a plant, its spread and height |
| `price` | Dollars for each square foot, foot or piece. Leave it out if you are not sure |
| `note` | A short note for the drawing |
| `drawing` | Required for an object: how it looks from above, with `[0, 0]` at its middle. A list of `{ line: [[x, y], ...] }`, `{ rect: [x, y, width, depth] }` and `{ circle: [x, y, radius] }` |

Once an add-on is on, people can type a material's name to draw it by hand. Nothing else is needed for that.

## Commands

```js
{ name: 'Parking', hint: 'how many stalls, like parking 12', draw(ask) { return [ /* shapes */ ]; } }
```

The person types the name and anything after it, then clicks twice: where it starts, and which way and how far it runs. `draw` is called many times while they move the pointer, to show a preview. Make it quick, and always give the same answer for the same `ask`.

`ask` holds:

| Field | What it is |
| --- | --- |
| `ask.text` | Everything typed after the name: `12 angled` |
| `ask.numbers` | The plain numbers in it: `[12]` |
| `ask.lengths` | The lengths in it, in feet: `9'6"` gives `[9.5]` |
| `ask.length` | Feet between the two clicks |
| `ask.selected` | The things selected, for a command that needs them. See below |

Return a list of shapes. Each says `what` it is, by a material's name, and where:

| Shape | Use it for |
| --- | --- |
| `{ what: 'Bench', at: [x, y], turn: 90 }` | An object or a plant. `turn` is in degrees and can be left out |
| `{ what: 'Fence', points: [[x, y], [x, y]] }` | A line. Add `closed: true` to join the ends |
| `{ what: 'Gravel', points: [[x, y], [x, y], [x, y]] }` | A surface. It closes itself |
| `{ what: 'Gravel', rect: [x, y, width, depth] }` | A surface or a closed line |
| `{ what: 'Gravel', circle: [x, y, radius] }` | A surface or a closed line |

`what` can be one of your materials, or any ordinary one the tool knows: Paving, Gravel, Lawn, Low wall, Fence, Edging, Bench, Bollard, Mulch bed, Red maple.

**To work from what is selected**, add `uses: 'selected'`. The person selects things, types the name, and there are no clicks. `ask.selected` is a list of `{ what, points, closed, at, width }`, in feet. Return shapes in those same coordinates.

If something is missing, tell the person in one plain sentence: `throw Error('Type how many, like parking 12.')`

## Hatches

Light gray · Dark gray · Cut joints · Pavers, running bond · Pavers, grid · Pavers, herringbone · Pavers, basketweave · Flagstone · Cut stone, mixed sizes · Natural stone · Boards · Cobblestone · Grass pavers · Brick on edge · Timbers · Gabion baskets · Concrete · Gravel · Fine gravel · Pea gravel · River stone · Riprap · Mulch · Grass · Meadow · Long grass · Ferns · Groundcover · Water · Dots · Tufts · Pebbles · Earth · Fine lines · Diagonal lines · Crosshatch · Slashes · Small tufts

## Limits

An add-on runs walled off. There is no internet, no files, no page, no `import`, no `fetch` and no `document`. Each call has one second. A command returns at most 2,000 shapes.

## Good manners

- Use plain, generic names. Leave out brands.
- Say it when a size is only typical. Don't call anything code-compliant or engineered.
- Do one thing well. Two small add-ons are better than one large one.

## A whole add-on

```js
// A row of parking stalls. Type "parking 12", then click where the row starts and which way it runs
addon({
  name: 'Parking',
  by: 'Document',
  about: 'A row of 9 by 18 foot stalls, counted by the stall. Confirm the size with your local code.',
  materials: [
    {
      name: 'Parking stall',
      is: 'object',
      made_of: 'Paint',
      // open toward the drive
      drawing: [{ line: [[-4.5, -9], [-4.5, 9], [4.5, 9], [4.5, -9]] }]
    }
  ],
  commands: [
    {
      name: 'Parking',
      hint: 'how many stalls, like parking 12',
      draw(ask) {
        // with no number, as many as fit between the two clicks
        const count = Math.round(ask.numbers[0] || Math.max(1, Math.floor(ask.length / 9)));
        const shapes = [];
        for (let i = 0; i < count; i++) shapes.push({ what: 'Parking stall', at: [i * 9 + 4.5, 9] });
        return shapes;
      }
    }
  ]
});
```
