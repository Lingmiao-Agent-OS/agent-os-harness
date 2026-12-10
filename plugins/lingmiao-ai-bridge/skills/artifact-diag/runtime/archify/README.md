# Archify architecture adapter

This directory is the first executable Archify integration for `artifact-diag`.
It keeps the architecture IR contract and deterministic responsibilities that
matter to the skill: schema-shaped input, stable auto/grid placement,
orthogonal connectors, accessible standalone HTML/SVG, and atomic publication.

The implementation is intentionally selective. It does not ship Archify's code
analysis modules, viewer, network brand capture, generated Simple Icons catalog,
or third-party brand assets. Components always use the local self-drawn semantic
icon set in `icons.mjs`; an authored `brand` field is reported as ignored.

Upstream reference: `tt-a1i/archify` commit
`62f3a995eb26ee23f784bdea4a7992340078e9be` (Apache-2.0). This adapter is an
independent, reviewed adaptation rather than a byte-for-byte vendor drop.
