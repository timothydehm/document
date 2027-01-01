# Document

A 2D drafting tool for landscape architecture. You draw at scale on the sheet, and the plans, schedules, quantities and costs stay in step.

It runs in the browser from one file, `index.html`. There is nothing to install and no account.

## Open it

Go to `https://timothydehm.github.io/document/`, or download `index.html` and open it in Chrome or Edge.

## Where your drawings are kept

Drawings are never uploaded. Each project is saved in your browser. To keep the files on your computer:

1. Click **Projects**, then **Choose folder**.
2. Pick or make a folder, such as `Documents/Drawings`.
3. If the browser asks, choose **Allow on every visit**.

Each project gets its own folder of ordinary files:

| File | What it holds |
| --- | --- |
| `plan/*.svg` | The drawing, in inches |
| `types.csv` | The table: materials, plants, sizes, prices, notes |
| `project.json` | Sheets, labels, title block, details |
| `refs/` | Aerials, surveys and photos |
| `exports/` | Bid form, plant schedule and estimate, rewritten on each save |

You can edit `types.csv` in Excel. The drawing updates when you come back to it. Close the file in Excel before you go on drawing.

If the same project changes in the browser and in the folder, both versions are kept.

Choosing a folder needs Chrome or Edge on a computer. In other browsers, use **Export project (.zip)** under **Print**.

## The basics

- **Draw:** type what a thing is, such as `driveway` or `hackberry 25'`, press Enter, and draw it.
- **Shapes:** outline, curve, freehand, box, angled box or circle. `A` steps through them. While placing a point of an outline, press and drag to curve that piece.
- **Edges and points:** select a shape, then click one of its edges. Type a length, or press `A` to switch it between straight and curved. Double-click an edge to add a point and keep dragging. Click a point and press `A` to round it.
- **Moving with neighbors:** on a plan, moving a shape moves only that shape. Press `N` while you drag to bring along the shapes that share its edges, just for that move, and `N` again to leave them. Buildings, locked things and, on a proposed plan, existing things never change shape.
- **Drawing off an edge:** start an outline on the edge of a shape, draw only the outside, and click back on that edge. The shared side is traced for you, curves too. Hold `Ctrl` to skip that.
- **Straighten:** type `ST` and pick two points on a shape. The edge between them becomes one straight line, and what shares it comes along.
- **Fill:** type `FS` and click an empty space to fill it up to the edges around it, or name what goes there: `fill lawn`. With a shape selected, `FS` grows that shape into the space you click.
- **Trim overlaps:** draw roughly, then type `OV`. Everywhere shapes lie on each other is hatched in red. Click a spot and the shape on top stays there; click again to give it to the other one. Click a shape anywhere else and all of it stays. **Trim all** does the rest by what is on top. A shape in the middle of another is left as it is.
- **Join, subtract, split:** select shapes and press `J` to make them one, `SU` to cut one out of the other, or `SP` to cut a shape in two.
- **Curves:** click a curved edge or a point and pull its handles. `H` puts handles on a corner, or takes them off. With the curve tool, press and pull as you place a point.
- **Sizes:** select a rectangle and type its width and length in the bar at the top, whichever way it is turned. Circles have a diameter, and walls and paths a width. For boards, pavers and lines there is an angle: 0 is along the long side, 90 is across.
- **Demolition:** go to the Demolition Plan and click what comes out. It gets a heavy dashed line and a row in the list. Click it again to keep it, or drag a box to mark several. Nothing is marked by itself, and the **Print** card says when new paving lies on old paving that isn't marked.
- **Moving existing things on site:** drag them on a proposed plan. The Demolition Plan then shows where they were, with an arrow to where they go, and they are not priced as new material. Put one back where it was and it is no longer moved. Deleting something existing on a proposed plan marks it to come out. `RL` picks several up from any plan and sets them down on the proposed one.
- **Copying between sheets:** `Ctrl+C`, go to the other plan, `Ctrl+V`. Or start **Copy**, pick a base point and change sheets before you set it down.
- **Materials:** each one is a flat gray, or a hatch: light gray lines on white. Each row of the table has a **Pattern**, and the whole project's table has the gray (**Tone**) of anything without one. A new thing takes the texture of what its name says it is made of: a deck starts with boards. The texture belongs to the material, so its finishes all share it. To change what a shape is, select it and type `/gravel`. Gravel, fine gravel, pea gravel, river stone and riprap each look like themselves, and so do long grass, ferns, groundcover and meadow. Loose stone and plants cross their line a little, as they do on the ground, and the line stays on top to select and edit. They stop at buildings, and stone stops at paving and at any edging, curb or wall drawn along it. Solid stone stays inside its line: **Natural stone** for a slab, step, curb, ledge or wall, and **Cut stone** or **Flagstone** for paving. Name a thing granite, bluestone or stone step and it starts out that way. A boulder has a few edges and a shaded side, and water has lines that follow its bank. Every line in them is the same thin gray. Shade is a few more lines on the side away from the sun, on some stones and leaves. On a step or border, boards follow each side and miter at the corners. Patterns are drawn for the sheet's scale and look the same at every zoom as they do in print. Pavers, bricks, tile, cobblestone, flagstone and boards are drawn at their true size. Where they would be too small to read at that scale, only patches of them show, more toward the edges. Paving, stone and anything else built keeps its edges where two shapes meet; `J` joins them into one. To change some shapes and not the others, select them and press `Ctrl+U`.
- **Not in this drawing:** the last line of the table opens to every other material the tool knows, grouped by what it is made of, each with its texture. Click one to draw it, and it moves up into the table. Typing part of a name finds it too. Each is one broad material: colors, finishes, brands and sizes are yours to add. No thickness or price comes with the ones you add.
- **Once or repeat:** a tool does its job once and leaves what it drew selected. `L`, once you have started, keeps it going until Esc, and so does **Repeat** at the top of the tools. Shapes, plants, notes, labels, dimensions and copies each remember their own. Right-click runs the last command again.
- **Past the property line:** what you draw outside the site shows faint and can be selected and moved. It is not counted, and it does not print.
- **Shadows:** type `sh` to turn them on for everything with a height, and again to turn them off. They are also under **Settings**, with a short list of times of day and year. Height, north and the site's latitude set where each one falls, and it lands shorter on whatever is raised. A deck or a bed casts one once it has a height.
- **Guides:** press `G` for an endless line to draw against. Click an edge and type `4'`, or `5,4,5` for three in a row. `FG` fills the space between guides with one click. Guides never print, and each one puts itself away once something is drawn along it. `Shift+G` switches between auto, all and hidden. Click a guide to select it: drag it to move it, drag a dot to turn it about the spot where you took hold of it, or type its **Angle**. It settles on points and every 15°; hold `Ctrl` to go between.
- **Axis:** to draw square to something at an angle, such as a side yard, press `Shift+X`. Lines, boxes, typed sizes, dimensions, objects, lining up and the arrow keys all follow it, and the view stays as it is. A site that sits at an angle is offered by itself. For any other, type `axis` and click an edge that runs that way, or two points. While one is on, its name and angle show in red at the foot of the page, and two red lines cross at the pointer. `Shift+X` goes back and forth, and clicking the mark lists them all.
- **Sketch lines:** a line, box or circle drawn without naming a material is a sketch line. While one is in hand the rest of the drawing steps back, all but the aerial and your other sketch lines, so you can see what you are tracing. Select one and type what it is, such as `brick path`: a closed shape becomes that, and a line becomes a path 5' wide, or as wide as you say (`gravel path 4'`).
- **Aerials and surveys:** bring one in with **Add to this sheet**, by pasting it or by dropping it on the window. Click both ends of a length you know and type it, or type a PDF's printed scale, like `1"=20'`. Then click along anything that should be straight, such as a wall or a deck; there does not have to be a street. If you have already drawn something, match the picture to it instead: a spot on the picture, then the same spot on the drawing, and a second pair to turn and size it. The settings are beside the picture. The drawing shows there but can't be changed, except the site outline: click it to move its points and edges or curve them. `Shift+A` turns the picture under a sheet on and off.
- **Wireframe:** `Shift+W` shows every line a hair wide, colored by what it is, and circles line ends that stop just short of meeting.
- **Drawing and describing:** the bar at the top is one line for typing and for what to do next: the tool in hand and its next step, or the size of what is selected. What a thing is made of, its finish, pattern, price and notes are in the table. Paper size is with its sheet, on the left. Phones and tablets keep everything in the bar at the bottom.
- **Table:** on the right. `]` or its tab opens and closes it, and the page slides over to make room. **This sheet** has what is on the sheet you are on, and **Whole project** has everything; the project's total is at the bottom of both. Point at a row and its things light up in the drawing. Click it to select them. The box in a column heading sets whether that column prints. `Esc` closes the whole project's table, which covers the drawing. Copying, pasting and exporting rows are at its top.
- **Saying what something is:** a new shape or tree has no name yet, so select it, or leave a tree as you just planted it, and type: `brick path`, `Japanese maple`. The words go where they belong, and a common plant brings its botanical name. For something that already has a name, press `/` first: `/limestone`, `/6' high`, `/$12`, `/honed`, or several with commas, `/red oak, 3" cal`. Without it, words draw the next thing. A fact goes only for what is selected, which gets a row of its own if the rest of its kind is different; the second choice in the list is all of that kind.
- **Filling in facts from the keyboard:** `/` alone lists everything there is to say, with what each one says now. `↑` and `↓` move through it. On any row, type to fill it in, or press `Enter` or `→` to open it with what it says now, or its choices. `Enter` saves it and goes back to the list for the next one. `←` or `Esc` goes back without changing it.
- **Selecting what is similar:** with something selected, press `/` twice for the ways other things on the sheet are like it: the same kind, all shrubs, the same material, no price yet, and so on, with how many of each. As you move through them they light up in the drawing. `Space` combines two or more. `Enter` selects them and opens the list, so one change goes to all of them.
- **What is in the table:** **Whole project** has everything that is drawn, once. **This sheet** is the same rows, only the ones on that sheet. New things come first with their prices, then what isn't counted and why (no name yet, outside the site), then what was there before. Each existing tree has its own species, trunk, width and height. `Shift+T` goes from what is selected to its row and back.
- **Match:** when something got separated from the others like it, select it, type `ma` and click one it should be the same as. It takes that one's kind, size and finish, and keeps its place, shape and own note. With nothing selected, `ma` works like an eyedropper: click the one to copy from, then each one that should be like it.
- **Plant sizes and tags:** a common plant starts at the size it usually grows to, and the **Width** in the table is the width that is drawn. When some of a kind differ it says **Mixed**, and typing a width there sets them all. A plant's tag is two letters of its genus and two of its species, `COFL` for Cornus florida. A second one with the same letters adds its cultivar's initials or a number. Click a tag in the schedule to type your own.
- **Eye and lock:** point at a row of the table and two gray icons show to its left. The eye takes that thing off the screen so you can work on what is under it; it still prints and still counts. The lock keeps it from being picked or moved, and you can still snap to it. **Everything existing**, under the last row, does both for all that was there before.
- **Selecting with a box:** drag to the right to select only what is fully inside the box, or to the left for everything it touches. What it would take lights up as you drag. Hold `Shift` to add to what is already selected.
- **Label:** click a thing, then where its label goes. For plants, click several to put them on one tag.
- **Adjust view:** type `av`, or use it under **Settings**, to move the drawing on its sheet and change its scale. The paper holds still: drag to move, scroll or press `+` and `-` for the scale, and press Enter when done. **Fit to sheet** puts the whole plan back. It is also in the scale list, under the sheet's name or by clicking the scale in the title block. Sheets that share a layout change together unless you clear the box in the bar.
- **Enlarged plans:** choose **Enlarge** or type `v`, then drag a box around part of a plan. It is drawn again, larger, beside the plan if there is room, and otherwise on a detail sheet or one of its own. **Sheet**, then **Enlarged Plan**, always gives it its own sheet. It stays live, it labels itself, and the plan shows where it came from. Select it to pull its corner for more or less, to adjust its view or to move it to another sheet.
- **Section:** draw the cut on the plan, then draw boxes. Each box takes its space from what is under it.
- **Details:** a new detail starts with the ground across its full width. Edges two pieces share are one edge: push it and one grows as the other shrinks. Move a curb and the layers beside it follow, and dimensions keep up. Hold `Ctrl` to move a piece alone. Drag a piece of a detail that comes from the list and it turns into shapes you can edit.
- **Standard details:** paving, gravel, mulch bed, low wall, curb, fence, steel edging, tree and shrub planting draw themselves from the list. Change a depth or height and every place that uses it follows. Drag a piece to change only that drawing. They are plain construction for ordinary conditions, a starting point to take to a landscape architect or engineer, not a design. Each is marked typical, and a wall outside standard low wall sizes says it needs an engineer instead of giving a footing.
- **Three drawers:** the sheets and the project on the left, everything in the drawing on the right, and everything the program can do at the top.
- **Tools:** press `?`, or its tab under the bar, to pull the tools down. Each one says what it does and which keys start it. Typing lights up the ones that fit, by other names too: `parallel` finds Offset and `round corner` finds Fillet. Enter or a click starts one and puts the drawer away. With a tool in hand, its settings are at the top of the drawer, and clicking its name in the bar opens them. Names of materials and plants can be typed there as well, or anywhere else.
- **Sheets:** on the left. `[` or its tab opens and closes them. At the top is what every title block says: project, address, date and how sheets are numbered. Each sheet then has its scale, paper and site under its name, or the drawings on it, and picking one of these changes it. Click the name of the sheet you are on to rename it. `↑` and `↓` go through the sheets when nothing is selected, and dragging one changes the order. The eye beside a plan or a picture shows it lightly under the one you are on. It never prints that way.
- **Seeing the whole page:** `Shift+Z` fits the page in the window from wherever you are. Press it again to go to what is selected.
- **Magnifier:** while you place a point or drag a corner, a circle beside the pointer shows the lines five times larger, in wireframe, wherever they meet. The red mark is where the point goes and the small cross is where your hand is. Type `magnifier` to turn it off or on.
- **Add-ons:** type `add-ons`, or use it under **Settings**. An add-on is one small file that brings materials and typed commands. **Parking** comes with the tool: type `parking 12`, click where the row starts, then which way it runs. Tick one off to put it away; what it drew stays, and a project opens the same without it. To make one, press **Copy the guide**, paste it to an AI with what you want, and paste its answer back.

## Making it better with add-ons

The tool decides how a drawing looks: line weights, hatches, labels, the table, undo and printing. An add-on only says what things are and where they go, so everything it draws matches the rest.

[The guide](add-ons/GUIDE.md) is one page, written so an AI can follow it. [Parking](add-ons/parking.js) is a whole add-on in under forty lines. There is nothing to install or compile.

- **Bring one in** by pasting it, choosing its file, or dropping the file on the window. With a folder chosen for your projects, files in a folder inside it called `add-ons` are listed too, and are off until you turn them on.
- **Add-ons are walled off.** They run in a sealed frame with no internet, no files and no way to read the drawing, apart from what is selected when a command asks for it. The tool checks what they answer, and one Undo takes it back. One that runs on too long is stopped.

## Changing the code

The code is in `src/`. `npm run build` puts it together into `index.html`, which is the one file the app runs from. Change `src/`, not `index.html`.

| Folder | What is in it |
| --- | --- |
| `src/app/core` | The project, undo, geometry, units, and what a new project starts with |
| `src/app/model` | What things are: materials, plants, names, ground, grading, drainage, quantities, checks |
| `src/app/draw` | How things look on a plan: hatches, joints, line weights, dimensions, labels |
| `src/app/sheets` | Sheets, layouts, sections, details, insets, schedules, title block |
| `src/app/view` | Drawing to the screen, zooming, wireframe |
| `src/app/ui` | The bar and the three drawers: the sheets, the tools, the table and its columns. Print card |
| `src/app/edit` | Tools, pointer, snapping, edges, guides, typing on the sheet |
| `src/app/photo` | Aerials and surveys, and fitting them to measurements |
| `src/app/commands` | Typed commands and keys |
| `src/app/addons` | Running add-ons walled off, checking what they answer, and their list |
| `add-ons` | The add-ons that come with the tool, and the guide for making one |
| `src/app/files` | Saving, folders, zip, spreadsheet, PDF, DXF |
| `src/styles.css`, `src/index.html` | Styles and the page |
| `src/vendor`, `src/fonts` | Libraries and fonts, unchanged |

Each file opens with a line that says what it is for. The files share one scope and load in the order of `src/app/files.json`; add a new file there.

- The whole project is one object, `D`. Every change goes through `commit(() => ...)`, which handles undo, redrawing and saving.
- `render()` draws the page, `over()` draws what sits on top of it, `strip()` the sheets drawer, `panel()` the bar for what is selected and `opts()` the tool in hand.
- Small choices, such as which drawers are open, are kept with `remember()` and read with `recall()`. They are not part of a project.
- A tool is a line in `CM` in `commands/commands.js`. To show it in the tools drawer, add it to `TOOLS` in `ui/tools-drawer.js` with a few words on what it does.

You need [Node](https://nodejs.org). Run `npm install` once, and `npx playwright install chromium` for the check.

| Command | What it does |
| --- | --- |
| `npm run build` | Makes `index.html` |
| `npm run check` | Tries the drawing tools, the table, typing, undo, saving, two open tabs, PDF, DXF and zip in a real browser |
| `npm run check -- older.html` | Also compares every sample sheet, the PDF, the DXF and the project files with an older version |
| `npm run format` | Lays the code out and builds |

## License

[MIT](LICENSE): anyone may use, change and share it, including in paid work, as long as the notice stays with it. What you contribute, add-ons included, is shared under the same license. The software below keeps its own.

It comes with no warranty. The details, sizes and checks are typical starting points, not engineering or legal advice. Confirm them for each site.

## Included software

- [Clipper](http://www.angusj.com) 6.4.2, Angus Johnson, Boost Software License 1.0
- [jsPDF](https://github.com/parallax/jsPDF) 2.5.1, MIT License
- [JSZip](https://stuk.github.io/jszip/) 3.10.1, MIT License
- [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), SIL Open Font License 1.1
- [PDF.js](https://mozilla.github.io/pdf.js/), Apache License 2.0, downloaded only when you bring in a PDF
