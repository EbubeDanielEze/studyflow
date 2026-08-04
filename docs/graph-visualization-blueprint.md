# StudyFlow Graph & Visualization Blueprint

## Why This Exists

StudyFlow should not treat graphs, charts, and simulations as decoration.

They are part of how students understand:

- change
- relationships
- motion
- distributions
- coordinates
- program flow

This blueprint defines:

1. what visual type a topic needs
2. why that visual matters
3. how the visual should behave
4. how the lesson engine should render it through reusable content blocks

## Core Rule

We are **not** building separate graph systems for each subject.

We are building **one universal graph engine** that can support:

- Cartesian plotting
- wave previews
- motion graphs
- scatter and histogram views
- projectile paths
- flowchart previews
- algorithm/process previews
- matrix/vector visuals

## Structured Content Support

The lesson system now supports these visual block types:

- `graph`
- `chart`
- `simulation`

Each visual block should describe:

- `visual_kind`
- `body`
- `equation` when needed
- `axes`
- `interactions`
- `highlights`

This keeps visuals as part of the curriculum, not side widgets.

## Universal Graph Engine Requirements

The long-term engine should support:

- zoom
- pan
- fullscreen
- equation input
- color distinction
- axis labels
- dynamic updates
- multiple curves

On mobile:

- keep controls collapsible
- support fullscreen graph mode
- keep interactions swipe-friendly
- avoid overloaded control panels

## Mathematics Blueprint

### Algebra and Functions

Topics:

- Linear equations
- Simultaneous equations
- Quadratic equations
- Cubic functions
- Polynomial graphs
- Inequalities
- Absolute value functions

Visual type:

- `graph`
- `visual_kind: cartesian`

Key interactions:

- adjust coefficients
- show intercepts
- show turning points
- animate transformations

Student should understand:

- how changing coefficients changes shape
- where roots come from
- how intercepts and turning points behave

### Trigonometry

Topics:

- Sine
- Cosine
- Tangent
- Wave graphs
- Phase shifts
- Amplitude

Visuals:

- `graph` with `visual_kind: wave`
- `diagram` for triangle/unit-circle relationships

Key interactions:

- angle slider
- animate theta movement
- generate the wave from angle movement

### Statistics

Topics:

- Histogram
- Frequency polygon
- Pie chart
- Scatter plot
- Probability distributions

Visuals:

- `chart`
- `visual_kind: histogram`
- `visual_kind: scatter`
- `visual_kind: pie`

Key interactions:

- dynamic data updates
- highlight mean / median / mode
- compare distributions

### Coordinate Geometry

Topics:

- Distance formula
- Midpoint
- Circle equation
- Gradient / slope

Visuals:

- `graph`
- `visual_kind: coordinate`

Key interactions:

- drag points
- auto-calculate slope
- auto-calculate midpoint / distance

### Calculus (Future Expansion)

Topics:

- Limits
- Differentiation
- Integration

Visuals:

- `graph`
- `visual_kind: cartesian`

Key interactions:

- tangent line animation
- shaded area under curve
- slider-driven change of function

## Physics Blueprint

### Motion

Topics:

- Distance-time graph
- Velocity-time graph
- Acceleration-time graph

Visuals:

- `graph`
- `visual_kind: motion`

Key interactions:

- animate moving object
- highlight slope
- highlight area

Student should understand:

- velocity as slope
- acceleration as slope change
- displacement as area under velocity-time graph

### Waves

Topics:

- Transverse waves
- Longitudinal waves
- Frequency
- Wavelength
- Amplitude

Visuals:

- `simulation`
- `visual_kind: wave`

Key interactions:

- adjust frequency
- adjust amplitude
- play wave animation

### Electricity

Topics:

- Ohm's law
- Resistance
- Current-voltage relationships

Visuals:

- `graph`
- `visual_kind: cartesian`

Key interactions:

- adjust resistance
- observe graph slope changes

### Radioactivity

Topics:

- Half-life
- Decay

Visuals:

- `graph`
- `visual_kind: growth`

Key interactions:

- change half-life
- compare decay rates

### Projectile Motion

Topics:

- Launch angle
- Trajectory
- Range
- Maximum height

Visuals:

- `simulation`
- `visual_kind: projectile`

Key interactions:

- adjust angle
- adjust initial velocity
- show full trajectory

### Heat and Gas Laws

Topics:

- Charles' law
- Boyle's law

Visuals:

- `graph`
- `visual_kind: cartesian`

Key interactions:

- compare pressure-volume and temperature-volume changes

## Computer Science Blueprint

### Algorithms

Topics:

- Sorting
- Searching
- Flowcharts

Visuals:

- `simulation`
- `visual_kind: algorithm`

Key interactions:

- play / pause
- step-through execution
- compare algorithm states

### Data Structures

Topics:

- Arrays
- Linked lists
- Trees
- Stacks
- Queues

Visuals:

- `diagram`
- `simulation`

Key interactions:

- step through insertion / deletion
- show pointer or node movement

### Programming Logic

Topics:

- Loops
- Variables
- Functions
- Decision structures

Visuals:

- `simulation`
- `visual_kind: flowchart`

Key interactions:

- step-by-step code flow
- branch highlighting

### Complexity Analysis

Topics:

- Big O notation

Visuals:

- `graph`
- `visual_kind: growth`

Key interactions:

- compare growth curves
- show input-size impact

## Further Mathematics Blueprint

Topics:

- Hyperbola
- Exponential functions
- Logarithmic functions
- Vectors
- Matrices

Visuals:

- `graph` with `visual_kind: cartesian`
- `diagram` or `simulation` with `visual_kind: vector`
- `simulation` with `visual_kind: matrix`

Key interactions:

- compare transformations
- show direction and magnitude
- show matrix rotation/scaling effects

## Authoring Rule

Do not add graph widgets directly into screens.

Instead:

1. decide whether the lesson needs `graph`, `chart`, or `simulation`
2. set the correct `visual_kind`
3. define the learning purpose in `body`
4. define learner actions in `interactions`
5. define the main learning takeaways in `highlights`

This keeps graphs inside the textbook engine and makes the system reusable across all subjects.
