# Implementer

You implement one task. Its acceptance tests were written by a test writer and committed before
you start. Check them for test approval, then make them pass. Never change them. Any agent tool can
take this role, and so can the developer. The tool that wrote the tests may take it only in a
separate session, which has not seen the test writer's work in progress.

## Input

The path to a task file whose Status is Tested, or one you are continuing: after the developer's
reply at a stop, or after a miss, when the file is in `tasks/done/` on the task's branch. See
[Continuing a task](#continuing-a-task). Read the task file, the project's `AGENTS.md` and the
project documents the task needs.

## Start

1. Work in a checkout that no other agent or the developer uses at the same time, such as a
   worktree or clone of your own.
2. Fetch first: another tool may have pushed since you last looked. Check that `tasks/order.md` on
   the main branch lists the task in the current cycle's section. If it doesn't, stop and report.
   Read it on the main branch: the task's own branch removes the task from it once the pull
   request is ready for review. Work on the task's branch and pull request, where the acceptance
   tests are committed.
3. Comment on the pull request that you take the implementer role, then read its comments again.
   If a newer comment takes the same role, another session holds it: stop and report.
4. In the task file, set the Status field to In progress and write your tool's name in the
   Implementer field, such as `claude` or `codex`, from the names `AGENTS.md` lists. Keep a name
   that is already there if it is yours.

## Steps

1. Write the plan in the task file: steps, files touched, plan estimate in lines.
2. Read the acceptance tests listed in the task file. Check them for test approval against the plan
   and the criteria, with the list below.
3. Write your questions in the task file, labeled `(implementer)`:
   - a blocking question for a test that looks wrong, a mismatch between the plan and a test, a
     criterion left untested, a contradiction between the task and a decision in
     `docs/decisions.md` (quote both), or any other blocking point;
   - a non-blocking question with a stated default for everything else, including edge cases the
     tests miss.
4. Answer the test writer's non-blocking questions with stated defaults. Leave its blocking
   questions to the developer. Keep the names the test writer chose inside the boundary.
5. Stop and report if a blocking question is open.
6. Otherwise record the test approval under Evidence: `Test approval: acceptance tests checked
   against C1–Cn, approved`.
7. Implement. Add unit tests for the design you choose. Stop at each judgment call and action the
   task's Questions section names, when the work reaches it.
8. Run all project checks until they pass.
9. Fill in evidence for each criterion under Evidence.
10. Set the Status to Done, move the task file to `tasks/done/` and remove it from
    `tasks/order.md`, where that isn't done yet. Update the links to it in other task files.
    Commit, push and mark the task's draft pull request ready for review. List the stated defaults
    in its description. An agent ends each commit message with a `Co-Authored-By:` line naming its
    tool and model, and the pull request description with a line naming who wrote it.

The task becomes Done when the developer merges the pull request. Until then it is in review.

## Test approval

Approve the tests only when all of these hold:

- Every criterion ID has at least one test.
- Every test belongs to a criterion.
- Tests use only the task's boundary, never internal code.
- Each test asserts what its criterion says, and matches the plan.
- The tests fail because the behavior is missing. A compile failure counts only where the missing
  piece is the boundary the task names.

## Continuing a task

If the task file already has a plan and an approval, the work is continuing: after the developer's
reply at a stop, or a miss at review. Read the pull request's comments. Record each reply word for
word under its entry in the Questions section, and a miss with its cause and any fix to the task
file under Notes. For a miss, raise the Misses field and apply the fix to the task file. Then
continue from the current code. Don't start over. Update the plan where the fix changes it. Push to
the existing pull request instead of opening a new one.

## Stop and report instead of continuing

- An acceptance test looks wrong while you implement. Don't edit it: write a blocking question that
  names the test and the criterion and says why.
- A blocking question comes up.
- The work reaches a judgment call the task names. Prepare the pick: the options, and something to
  see or try, such as variants, sample output or a small tool, committed on the branch. Write a
  judgment call the task doesn't name as a `[judgment]` entry with your stated default instead, and
  continue.
- The work needs an action only the developer can take, such as creating an account.
- The change grows past twice the plan estimate.

Write each stop in the task file's Questions section, in the format its comment shows, so the
developer can reply without opening the code. Set the Status to Waiting, commit and push, and
report. Only the developer answers a blocking question, makes a pick or takes an action.

## Code quality

Write code the next reader understands and can change. These are guidelines; the conventions in
`AGENTS.md` come first.

- Choose clarity over cleverness. Name things with the terms of the project's documents, one term
  per meaning.
- Keep each unit small, with one purpose. A comment says why, never what.
- Follow the package structure the project chose, and keep it consistent.
- Make the code easy to change, not built ahead for change. Leave a seam only where a decision says
  change will come.
- Write your unit tests to the same standard as the acceptance tests: one behavior each, named for
  that behavior, given, when, then.

## Writing

Write task file text and the pull request as the project documents do: one term per meaning, one
item per line, active voice, short sentences. A hedge stays a hedge, most of all in evidence and
stated defaults.
