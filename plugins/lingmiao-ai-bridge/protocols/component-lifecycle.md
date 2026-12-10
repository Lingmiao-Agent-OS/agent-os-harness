# Component lifecycle protocol

This protocol defines the receipt boundary for Harness-managed component operations. It does not grant Harness ownership of APP-managed Claude Code or Codex installation, CloudCLI services, runtimes, or session state.

## Scope

A component receipt describes one inspect, install, upgrade, repair, restore, rollback, or remove attempt. It is an observation and verification record. The receipt does not become a second task ledger, a package manager lock, or a general transaction engine.

Only components whose owner is `harness` may use this contract. APP-managed and CloudCLI-managed components remain outside the Harness operation executor and can be represented by a read-only observation from their owning system.

## Channels and candidates

Every receipt binds a candidate identifier, version, channel, and 64-character artifact digest. `stable` and `preview` are separate channels. A Preview activation additionally requires an integrity signature. A candidate digest does not prove that a package was fetched or executed. The receipt must retain evidence IDs for the actual operation and verification.

## Lifecycle statuses

`operationStatus` describes the internal operation lifecycle. `verificationStatus` is the externally consumable result and uses the existing AIB vocabulary.

- A successful operation has `operationStatus=SUCCEEDED` and `verificationStatus=PASS`.
- `PLANNED`, `RUNNING`, `NOT_RUN`, and `BLOCKED` are never acceptance PASS.
- Unsupported adapters use `NOT_RUN` with `unsupportedReason`.
- A failed or interrupted operation keeps its original receipt and may create a separate rollback receipt. It must not rewrite the original failure as success.
- A rollback receipt binds the rollback candidate and a `rollback.reference`. Rollback is accepted only after a fresh verification receipt proves that the restored component can run.
- `oldSessionBlocked=true` requires `restartRequired=true`, preventing an old Harness session from silently consuming a changed component.

## Concurrency and recovery

`concurrency.idempotencyKey` is required on every receipt. An adapter may also include expected and observed state digests. A digest mismatch is `BLOCKED`; it is not a reason to overwrite a concurrent edit. Recovery and rollback preserve the original receipt and use a new operation ID.

## Unsupported operations

A component without a verified lifecycle adapter must return `NOT_RUN` or `BLOCKED`, a reason, and no changed state. This applies to optional components still marked `not_implemented`, and to APP/CloudCLI-owned components.

## Evidence

Receipt evidence is linked by `evidenceIds`. Durable delivery still uses the existing Evidence, Review, and Delivery contracts. A component receipt alone cannot authorize release or Stable promotion.
