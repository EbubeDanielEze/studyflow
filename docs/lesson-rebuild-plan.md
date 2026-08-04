# Lesson Rebuild Plan

## Why We Are Rebuilding

The old lesson layer was written mostly as note-style text blobs. That made it hard to:

- teach beginners from zero
- support all subject types well
- match the premium lesson references consistently
- keep Math, Biology, English, Government, and commercial subjects inside one real system

We are no longer treating the lesson system as a notes page with patches.

We are rebuilding it as a **universal content engine**.

## Core Rule

We are **not** building a math-only UI.

We are building a single structured lesson system that adapts to subject type:

- `numerical`
- `science`
- `language`
- `theory`

Each subject uses the same engine, but a different combination of reusable lesson blocks.

## Universal Lesson Blocks

The new system is built from these content blocks:

1. `definition`
   - used for meaning, introduction, or basic explanation

2. `explanation`
   - used for classroom-style concept explanation

3. `notation`
   - symbols, formulas, operators, labels, grammar rules, or term mappings

4. `diagram`
   - figures, labeled visual explanations, or subject illustrations

5. `process`
   - ordered steps, stages, or sequence-driven explanation

6. `worked-example`
   - step-by-step solved example

7. `case-study`
   - theory/example block for subjects like Government, Economics, Literature

8. `try-it-yourself`
   - short guided practice with revealable answer

9. `key-points`
   - revision bullets and memory anchors

## Subject Modes

### Numerical

Used for:

- Mathematics
- Physics
- Chemistry
- Accounting
- parts of Computer Science

Preferred emphasis:

- definition
- notation
- worked-example
- try-it-yourself
- key-points

### Science

Used for:

- Biology
- Agricultural Science
- Geography

Preferred emphasis:

- definition
- diagram
- process
- try-it-yourself
- key-points

### Language

Used for:

- English
- Igbo
- Literature

Preferred emphasis:

- definition
- explanation
- worked-example
- try-it-yourself
- key-points

### Theory

Used for:

- Government
- Economics
- Commerce
- Civic Education
- CRS

Preferred emphasis:

- definition
- case-study
- process or feature-list
- try-it-yourself
- key-points

## New Authoring Standard

Every rebuilt lesson should be authored as structured content first.

That means:

- no more relying on one large note string as the primary source of truth
- each lesson should declare:
  - content mode
  - structured blocks
  - lesson metadata

Legacy `content` text can remain temporarily for compatibility, but it is no longer the target format.

## Rebuild Order

We should rebuild content in this order:

1. `Mathematics`
   - because it drives many of the learning and practice expectations

2. `Biology`
   - because it proves the science pattern

3. `English`
   - because it proves the language pattern

4. `Government`
   - because it proves the theory pattern

5. `Physics`
6. `Chemistry`
7. `Computer Science`
8. remaining arts, commercial, and faith-based subjects

## Topic Rebuild Standard

For each topic we rebuild:

1. create the full textbook topic map
2. create real subtopic/lesson units
3. author structured lesson blocks
4. attach topic-specific practice questions
5. attach topic-specific test questions
6. add examples, notes, and key-point review

## What “Done” Means

A topic is only done when:

- the lesson teaches from zero
- the structure matches the right subject mode
- the student can move through Learn, Examples, Notes, Practice, and Test smoothly
- the content no longer feels like revision notes or placeholders

## Immediate Next Step

The next implementation step is:

1. migrate lesson generation and authored seeds toward `structured_content`
2. create the first fully rebuilt subject/topic packs using that format
3. stop expanding legacy note blobs except where needed for temporary compatibility
