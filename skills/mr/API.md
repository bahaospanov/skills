# Showing an API change

An **API** here is any contract that code outside the change relies on: HTTP or GraphQL routes, an event's payload, a CLI's commands and output, a library's exports. The examples are HTTP; [Other APIs](#other-apis) maps the parts to the rest.

The section closes the Summary under `### API changes`. It answers a **caller**: what they must change, what they can now send, and what comes back. It also takes the reviewer to the code, by naming the **validation models**: the declarations in the code that check an input or shape an answer, such as a Pydantic class, a Zod schema, a DTO, a serializer or a GraphQL type. Input checked by hand has none, and its place in the section stays without a name.

## Gather the facts

1. **Compare the contract.** Dump it from the base and from the branch (the OpenAPI schema, the GraphQL SDL, the exported types, each command's `--help`) and compare the two dumps with a script or a schema differ. What a dump leaves out, such as hidden routes or which model a route answers with, comes from the handlers, both sides; so does the whole list where there is no dump.
2. **Replay the answers.** Run the base and the branch locally on the same data: seed the base, copy its database, migrate the copy. The seed fills every field the change reads, in each place an answer shows it, since an empty one hides its change. Send one list of requests to both, by a script that saves each answer, twice:
   - before any new data exists, with every value callers already send for an input the change reads, such as a header the base ignored. An answer can change here while its schema stays the same.
   - after the same writes to both, with the new fields filled.
3. **Compare the answers** pair by pair, with keys sorted (`jq -S .`) and what differs between any two runs evened out: times, new records' ids, signed URLs, lists with no set order. Where an answer and the dump disagree, such as a field left out against one sent as null, the answer is right.

Every route, field and answer in the section comes from these outputs, and every model name from the code: once the section is written, a script looks each one up on the branch, or on the base for a removed one. Done when every name is found and each difference in both comparisons is in the section, follows from a line in it, or is known not to reach a caller.

## Pick the parts

Compatibility and the parts that show the change itself are always there; the rest have to be needed.

| Part | When |
| --- | --- |
| [Compatibility](#compatibility) | always |
| [Routes](#routes) | a route is added or removed, or what a route accepts changes, or several routes change |
| [Types](#types) | a field or a type changes |
| [Before and after](#before-and-after) | an answer changes in a way its type doesn't tell |
| [Life of a state](#life-of-a-state) | the change adds a state that later requests move |
| [Errors](#errors) | a caller can get an error they couldn't before |

A small change, such as one new optional field, is the compatibility line and one block of a few lines, with no headings between them: the field inside its model, under the model's name. In a larger one each part after the compatibility lines has a `####` heading. A change that no caller can notice gets no section.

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

A small Mermaid state diagram, each arrow named by what causes it, then a table that walks one record through it, a row per request actually sent. When one caller moves the state and another reads it, what the reader then gets is a column too. A state with a single way in and out needs only the table.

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

## Relation to the Evidence

Answers shown here are evidence already: the Evidence points to them and adds the tests.

## Check the look

Mermaid is rendered as SKILL.md's "Before posting" says. The body also goes through the forge's own Markdown API before it is posted, to see that each table and block came out whole (a Mermaid block comes back as code, so only mermaid-cli proves it). Run it in the checkout, or name a self-hosted GitLab with `--hostname`: elsewhere `glab` asks gitlab.com and gets a 401.

```sh
gh api markdown -f mode=gfm -F text=@<body.md> > <scratch>/body.html
glab api markdown -F gfm=true -F text=@<body.md>      # JSON, the page is in .html
```
