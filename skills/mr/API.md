# Showing an API change

An **API** here is any contract that code outside the change relies on: HTTP or GraphQL routes, an event's payload, a CLI's commands and output, a library's exports. The examples are HTTP; [Other APIs](#other-apis) maps the parts to the rest.

What the description says about it answers a **caller**: what they must change, what they can now send, and what comes back. It also takes the reviewer to the code, by naming the **validation models**: the declarations in the code that check an input or shape an answer, such as a Pydantic class, a Zod schema, a DTO, a serializer or a GraphQL type. Input checked by hand has none, and its place stays without a name.

## Gather the facts

1. **Compare the contract.** Dump it from the base and from the branch (the OpenAPI schema, the GraphQL SDL, the exported types, each command's `--help`) and compare the two dumps with a script or a schema differ. What a dump leaves out, such as hidden routes or which model a route answers with, comes from the handlers, both sides; so does the whole list where there is no dump.
2. **Replay the answers.** Run the base and the branch locally on the same data: seed the base, copy its database, migrate the copy. The seed fills every field the change reads, in each place an answer shows it, since an empty one hides its change. Send one list of requests to both, by a script that saves each answer, twice:
   - before any new data exists, with every value callers already send for an input the change reads, such as a header the base ignored. An answer can change here while its schema stays the same.
   - after the same writes to both, with the new fields filled.

   An answer that stands beside a shot is for the record in the shot, in the state the shot shows: take both from one run, the before from the base run here on the same data. A deployed site holds other data and maybe other code, so its shot is no before. The record fills every field its screen shows, so no `null` stands under a text the reader can see. Where an empty field is the point, the text says what the page shows in its place and where that comes from.
3. **Compare the answers** pair by pair, with keys sorted (`jq -S .`) and what differs between any two runs evened out: times, new records' ids, signed URLs, lists with no set order. Where an answer and the dump disagree, such as a field left out against one sent as null, the answer is right.

Every route, field and answer in the description comes from these outputs, and every model name from the code: once it is written, a script looks each one up on the branch, or on the base for a removed one. Done when every name is found and each difference in both comparisons is in the description, follows from a line in it, or is known not to reach a caller.

## Where it stands

A change stands beside what it changes on a screen, so the reviewer reads the answer and its effect together:

| The change | Its place |
| --- | --- |
| [Compatibility](#compatibility) | the Summary, always |
| A route whose effect one of the MR's shots shows | the Evidence, [at that screen](#at-a-screen) |
| A route no shot shows: no page calls it, or the MR has no screenshots | the Summary's last part, `### API changes` |

An MR with both kinds has both places, and each route stands in one of them. Compatibility speaks for all of them, once: it opens `### API changes`, or, with no such section, is a paragraph of the Summary that starts with **For API callers:**.

A shape that several screens share is told in full at the first of them; the later ones name its model and cut their answers to the fields their marks explain, saying so. When more than about five existing models change, their table ([Types](#types)) stays in `### API changes`, and the screens name the models.

### At a screen

The Evidence goes screen by screen, a `###` heading each, the one the change is for first (the customers' page before the staff's), and how the shots were taken and the tests after them all. The line on how to read the arrows stands once, above the description's first routes block. A screen holds, in this order:

1. its [routes](#routes), with their models and what they gain
2. its shots, each with the answer behind it
3. a new model where the screen sends or gets it, as [Types](#types) shows it; an existing one that changes is a sentence with its file

How the answers join the shots depends on what sets one shot apart from the next:

- **The answer does**, as on a page that prints what it gets: the states stand one under another, each a bold line naming the state, its shot cropped to a wide strip around the change, and its answer right below, a field per line, each after as a `diff` against the state above it. Where the shot changes and the answer doesn't, the answer stands there again, and the line says it is the same and what the page now does with it.
- **The user does**, as in a form they open, fill and save: the flow stays one [storyboard](SKILL.md#screenshots) row, and the answers follow it, each opened by the marks it explains, or by its frame's state where it has none. The first is against the base, each later one against the frame before it, and an action with no frame of its own comes last.

A sentence ties each mark to the field behind it. Where the shots of a screen mark the same fields, one sentence above them does it for all: "In each shot, mark 1 is `status` and 2 is `hold`". A mark that neither a field nor the page's own code explains, or a note the answer contradicts, means that the shot or the text is out of date: take it again.

~~~markdown
### 1. The parcel page

```diff
   GET    /v1/parcels/{id}            → ParcelDetailRead
+    hold                             in the answer: HoldRead
```

In each shot, mark 1 is `status` and 2 is `hold`.

**Before:** the page has only the status, and nothing where the hold would stand

![before](./parcel-before.png)

```json
{
  "id": 81,
  "status": "moving"
}
```

**After, on hold:** a badge shows while `hold.releasedAt` is null, with the date from `hold.until`

![after](./parcel-held.png)

```diff
 {
   "id": 81,
   "status": "moving",
+  "hold": { "until": "2026-03-14", "releasedAt": null }
 }
```
~~~

## Pick the parts

The same parts serve both places, each where the change needs it:

| Part | When |
| --- | --- |
| [Compatibility](#compatibility) | always |
| [Routes](#routes) | a route is added or removed, or what a route accepts changes, or several routes change |
| [Types](#types) | a field or a type changes |
| [Before and after](#before-and-after) | an answer changes in a way its type doesn't tell |
| [Life of a state](#life-of-a-state) | the change adds a state that later requests move |
| [Errors](#errors) | a caller can get an error they couldn't before |

An `### API changes` with little to hold, such as one new optional field, is the compatibility line, a sentence naming the route, and one block of a few lines, with no headings between them: the field inside its model, under the model's name. In a larger `### API changes` each part after the compatibility lines has a `####` heading; at a screen the parts have none. A change that no caller can notice is left out.

### Compatibility

One or two lines, first: whether the change only adds, what is removed or changes its type, which callers see no difference, and which get another answer to a request they already send.

"Only additions" is a claim about callers, so it needs both comparisons clean. These look like additions and can still break one: a new required input, a stricter check, a changed default, a new value in an enum the caller reads, a field that can now be null.

### Routes

A `diff` block with every affected route, grouped by who calls it. The forge colours a line only by its first column, so the sign goes there:

- A new route is a `+` line, a removed one a `-` line.
- A route that exists already is a plain line, and what it gains or loses is a signed line of its own, indented under it. A `+` on the route itself would call it new.
- Each route has a line of its own, ending with its models: `→` the one it answers with, in its list or page wrapper, then `←` the one that validates its input. A line above the block says how to read the two arrows.
- What a route gains is an input, or a field in its body or its answer: name the field, which of the two it is in, and its model where it has one; Types shows the shape. A field in both is one line naming both models: `in the body: HoldIn, in the answer: HoldRead`.
- What a whole group gains is said once, under the group's name. What a few routes gain alike is said once under the last of them, the routes standing one after another, and the line says how many it speaks for (`on both`): without that it reads as the last route's own.
- The path the group's routes share stands in the group's line, once.

Each route is followed by the model it answers with (→), then the one that validates its input (←).

```diff
 /v1                                 customers
+  Accept-Currency                   a header, on every route below
   GET     /parcels                  → Page[ParcelRead]   ← ParcelFilters
+    ?held=true|false
+    hold                            in the answer, on each item: HoldRead
   GET     /parcels/{id}             → ParcelDetailRead
+    hold                            in the answer: HoldRead
+  POST    /parcels/{id}/hold        → HoldRead           ← HoldIn
+  DELETE  /parcels/{id}/hold        → HoldRead

 /v1/depot                           depot staff
   GET     /parcels                  → list[DepotParcelRead]
   GET     /returns                  → list[ReturnRead]
-    ?status=waiting                 on both, use ?held=true
```

What a route does differently with no field to show it, such as a new order of a list, is a sentence under the block.

### Types

Each model goes by its name in the code, and its fields are written as the JSON a caller sends or gets: the names on the wire, in the types of the callers' language. A comment on an answer's field says when it is present, empty or null; on an input's, what leaving it out, null and an empty value each do.

**New models** are a `diff` block, headed by the file they live in, each with what it extends. An enum is one line, `+HoldReason = "AWAY" | "MOVED"`:

New, in `parcels/hold.py`, written as the JSON a caller sees:

```diff
+HoldIn {
+  until: string               // a date, 14 days ahead at most
+}

+HoldRead extends HoldIn {
+  releasedAt: string | null   // null while the hold is on
+}
```

**Existing models that change** are a table, those of one file that change alike in one row:

| Model | File | Change |
| --- | --- | --- |
| `ParcelRead`, and `ParcelDetailRead` through it | `parcels/read.py` | gains `hold?: HoldRead`, left out when the parcel was never held |
| `ParcelFilters` | `parcels/filters.py` | gains `held?: boolean` |

A field that is removed or changes its type breaks callers, so its model gets a `diff` block too, where the red shows.

A model that keeps its shape but answers differently is one sentence under the table: `DepotParcelRead` now leaves held parcels' `eta` null.

Where the project has no validation models, a `diff` block shows each shape that changes, headed by the places it appears in (`// a parcel: in the list and on its own page`).

### Before and after

The same request on the base and on the branch, as a `diff` of the real JSON, headed by the request. Where the example shows what an input does, the two sides are that input's two values on the branch; a request callers already send stays base against branch. Each example picks its own two sides, and its heading names both.

An answer that changes for a request callers already send is always one of the examples. Choose up to three: the main case, a larger object cut to the fields that matter (say that fields are left out), and the edge case a reader would guess wrong, with a line on why it answers so.

`GET /v1/parcels/81`, once held and now released:

```diff
 {
   "id": 81,
   "status": "moving",
+  "hold": { "until": "2026-03-14", "releasedAt": "2026-03-12T09:30:00Z" }
 }
```

### Life of a state

A small Mermaid state diagram, each arrow named by what causes it, then a table that walks one record through it, a row per request actually sent. When one caller moves the state and another reads it, what the reader then gets is a column too. A state with a single way in and out needs only the table. Shots that show each state with its answer replace the table.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Moving
    Moving --> Held: customer holds it
    Held --> Moving: customer releases it, or the date passes
    Moving --> Delivered
```

| Step | Request | `hold` in the answer |
| --- | --- | --- |
| 1. The customer goes away | `POST /v1/parcels/81/hold`<br>`{ "until": "2026-03-14" }` | `"releasedAt": null` |
| 2. They come back early | `DELETE /v1/parcels/81/hold` | `"releasedAt": "2026-03-12T09:30:00Z"` |

In a table cell a `|` is written `\|`, also inside backticks.

### Errors

One line per new error: what causes it, the status, and the message quoted from the answer. A value outside a new input's allowed list counts; a value of the wrong type, such as a number for a text, is left out, since Types already tells it.

A date more than 14 days ahead is a 422: `until must be within 14 days`.

## Other APIs

The parts and the facts behind them stay the same; what fills them changes:

| API | Routes | Before and after |
| --- | --- | --- |
| CLI | commands, their flags indented under them | the same command's output and exit code |
| Event or webhook | event names, grouped by who receives them | the payload the same action sends |
| Library | exported functions, with their signatures | what the same call returns or throws |

An event's models are its payload schemas, and a library's are its exported types.

## Check the look

Mermaid is rendered as SKILL.md's "Before posting" says. The body also goes through the forge's own Markdown API before it is posted, to see that each table and block came out whole (a Mermaid block comes back as code, so only mermaid-cli proves it). Run it in the checkout, or name a self-hosted GitLab with `--hostname`: elsewhere `glab` asks gitlab.com and gets a 401.

```sh
gh api markdown -f mode=gfm -F text=@<body.md> > <scratch>/body.html
glab api markdown -F gfm=true -F text=@<body.md>      # JSON, the page is in .html
```
