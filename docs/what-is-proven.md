# What is proven

Each claim of this site, with its proof. "Start check" is `./start.sh --check`.

| Claim | Proof | State |
| --- | --- | --- |
| Each repo on the start page has its own changelog page and feed | Start check: it loads every page and feed and follows every link between them | proven |
| The merged pull requests and releases are real | Each entry links to its pull request or release on GitHub | proven |
| Every page works without a build step | Start check on a fresh clone: the files are served as they are | proven |

## Not proven yet

| Claim | What is missing | State |
| --- | --- | --- |
| The pages are always up to date | The last update in this repository is from 2026-12-16. The page shows the time of its last update | not proven |
| The numbers of pull requests and releases are complete | A test that compares them with GitHub | not proven |
| The weekly summaries in plain words are exact | A review by a person; the linked pull requests are the source | not proven |
