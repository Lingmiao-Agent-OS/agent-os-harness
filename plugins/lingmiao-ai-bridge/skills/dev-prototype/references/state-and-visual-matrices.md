# state and visual matrices

**Load trigger:** Read when designing detailed page/state/event/responsive/accessibility and token matrices.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

## High-fidelity page and state contract

Before implementation, write a compact page map and state matrix. IDs remain
stable when the baseline is revised.

### Page map

For every page, record its `PAGE-N` ID, purpose, actor, route, entry paths,
exit paths, primary action, secondary actions, and related feature or journey
IDs from discovery. List shared shell elements such as navigation, breadcrumb,
notifications, modal layers, and footer. Record whether a page is new,
existing, or an embedded section.

### State matrix

For every page or meaningful component, record `STATE-N` entries for the states
that a reviewer can encounter. Include the trigger, visible content, available
actions, focus target, URL or navigation result, and data fixture.

| State family | Minimum question to answer |
| --- | --- |
| Initial or loading | What appears before data is ready, and how does layout remain stable? |
| Empty or first-use | What does a new user learn, and where is the first action? |
| Populated | What is the hierarchy at normal density and at the largest expected content size? |
| Editing or pending | How is progress shown, and what prevents duplicate or ambiguous actions? |
| Success | What changed, how is it confirmed, and where can the user continue? |
| Validation or domain error | Which field or action needs attention, and is the recovery path visible? |
| Permission or unavailable | What can the user still do, and is the reason safe to disclose? |
| Not found or stale | How does the user recover without a dead end? |
| Offline or dependency failure | What remains usable, and how is retry communicated? |

Add state families that are specific to the product. Do not invent states only
to make the matrix look complete. A state can be intentionally omitted when
the omission and evidence are recorded.

### Event map

For every `EVENT-N`, record the actor gesture or keyboard command, precondition,
visible immediate feedback, resulting state, side effect or stub, analytics or
audit signal when required by an existing contract, and reversibility. Cover
pointer, keyboard, focus, submit, cancel, back, retry, escape, and deep-link
behavior when they apply. No primary action is complete until its loading,
success, failure, and recovery outcomes are reviewable.

### Responsive matrix

Use the project's existing breakpoints. If none exist, record named viewport
classes instead of silently adding a framework convention. Capture at least
mobile, tablet, laptop, and wide desktop. For each class state the navigation
model, column changes, content order, overflow behavior, touch target size,
focus visibility, and typography adjustments. A layout with horizontal scroll,
clipped controls, or an unreachable primary action is not an approved state.

## Visual contract

Keep visual decisions explicit and reusable.

- **Hierarchy** records page title, section order, primary action, secondary
  action, status messaging, and the visual weight that distinguishes them.
- **Tokens** record semantic colors, typography roles, spacing scale, radii,
  borders, shadows, surfaces, icon family, and motion durations. Prefer the
  project's existing tokens. A new token needs a reason and an owner.
- **Components** record the component name, anatomy, variants, states,
  content constraints, and responsive behavior. Avoid creating a new component
  for a one-off decoration.
- **Interaction** records hover, focus, pressed, disabled, loading, success,
  error, and reduced-motion behavior. Every icon-only control has an accessible
  name. Every form field has a visible label and an error associated with the
  field.
- **Content** records representative copy, maximum expected labels, numbers,
  dates, localization pressure, and whether truncation or wrapping is allowed.
- **Accessibility** records contrast check results, keyboard order, focus
  treatment, semantics, screen-reader announcements, zoom and reflow behavior,
  and touch target evidence.

The contract governs approved visual and interaction behavior. Product rules,
permissions, data ownership, API contracts, and non-functional requirements
remain in the blueprint and downstream Feature Spec.
