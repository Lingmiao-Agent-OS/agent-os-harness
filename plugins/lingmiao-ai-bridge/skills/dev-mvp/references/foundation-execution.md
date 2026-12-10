# foundation execution

**Load trigger:** Read before implementing a nontrivial foundation slice, migration, identity adapter or real host verification.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 1. Establish scope and evidence

Identify the blueprint or architecture spine, the chosen runtime, the first
user action, and the success checks. List the existing entry points, package
scripts, environment files, migration system, test commands, and deployment
files. Check the working tree and branch before edits. Record the baseline
revision when version control is available.

If the repository has no blueprint, write a short assumption block in the plan
that names the missing decision and the reversible choice being used. Keep the
first loop to one cohesive user outcome.

### 2. Select the smallest architecture profile

Confirm the runtime and framework from existing code or the approved starter.
Write the module map and dependency direction. Name the persistence boundary,
tenant source, authentication adapter, public API version, health probes, and
first loop. Record deferred infrastructure and the evidence that would activate
it.

Use a current primary source to verify any framework, database driver, ORM,
identity library, or telemetry package before adding it. Keep dependency ranges
exact and update the lockfile in the same change.

### 3. Scaffold the runnable service

Create or repair the single application entry point, environment schema, local
configuration example, build and start scripts, and graceful shutdown. The
service must start with a clean configuration error when a required variable is
missing. Do not hide startup failures behind defaults that would be unsafe in
production.

Create the module directories with domain, application, and infrastructure
responsibilities visible in the tree. Add the boundary check and the smallest
unit test proving a core rule without bootstrapping the framework.

### 4. Establish data and tenant boundaries

Add the first module's migration, model mapping, repository port, and concrete
adapter. Add the tenant context and query constraint before adding a controller.
If native row-level security is selected, add policy migration, connection
session setup, and a test that proves a wrong tenant cannot read or write a row.

Run migrations against a clean database and run the adapter integration tests
against the real database engine or a repository-approved equivalent. Do not
replace tenant-isolation checks with mocks.

### 5. Establish authentication and authorization

Implement the identity-provider port, token verification, request context,
tenant membership lookup, and permission guard. Use a clearly marked local
adapter for development and a production configuration that requires a real
issuer, audience, signing key, or equivalent trust configuration.

Test absent, malformed, expired, and valid credentials. Test a valid user in
Tenant A against Tenant B data. Test a role or permission denial inside the
same tenant. Verify that logs and errors do not expose credentials.

### 6. Expose the API and health probes

Implement the first loop's versioned request and response contract. Add input
validation, error mapping, correlation identifiers, and OpenAPI or equivalent
contract output. Add liveness and readiness probes and their tests. Exercise
both probes while the database is available and while it is unavailable.

Run the service through its normal start command. Do not rely on calling a
controller or use case directly for the smoke test.

### 7. Build one first real loop

Choose the smallest domain action that demonstrates product value. It should
include an authenticated request, tenant resolution, validation, a domain rule,
a real persistence write, a real persistence read, and the documented response.
Use the module's repository port and application use case. Publish a domain
event through the in-memory event-bus port only when an event is part of the
chosen action or required by the architecture.

Prove the happy path and at least one meaningful domain failure. Prove that
records from another tenant are invisible and cannot be modified. Keep this
loop deliberately small so the next feature can reuse the pattern without
copying infrastructure code.

### 8. Verify and hand off

Run the repository's formatter, linter, type checker, unit tests, integration
or contract tests, migration checks, and HTTP smoke test. Run `git diff --check`
and inspect the diff for credentials, unpinned dependencies, accidental public
routes, direct cross-module persistence access, and framework imports in the
domain.

Treat verification as evidence rather than a claim. A repository scan that sees
zero target files must fail or be reported as unverified. A version-neutral
controller carries a nearby justification comment. Every command recorded in
the plan must resolve to an existing script or target, and commands that were
not run are labelled as pending.

Update the MVP plan with commands, results, and any environment prerequisites.
List deferred decisions with their activation evidence. Hand off the repository
at the first-loop boundary. A later feature run should start from the existing
module and use case rather than re-scaffolding the service.
