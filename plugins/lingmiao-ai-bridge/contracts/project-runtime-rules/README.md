# Project runtime rules contract v1

`aib/project-runtime-rules/v1` is a read-only projection of project development rules.

The projection is produced from Harness-managed rule files and carries a source path, source revision, policy digest, applicable hosts, P1/P2 command classification, observation status and references. It does not execute any command or write rule files.

- Harness owns the rule source, digest and evidence references.
- The APP may display the projection and expose an explicit rule editing entry.
- CloudCLI and the Agent may read approved rules and execute them through their own runtime authority.
- The projection does not create a task, session, installer or release authority.

`status=PASS` describes a validated observation. `NOT_RUN` means the source was found but execution or host verification has not occurred. `BLOCKED` means the projection cannot be safely consumed. The status must remain visible to consumers.
