# 🤝 Contributing

![Changes: by pull request](https://img.shields.io/badge/Changes-by%20pull%20request-2E7D32?style=flat-square&logo=github&logoColor=white) ![Publishes from: main](https://img.shields.io/badge/Publishes%20from-main-0B7A75?style=flat-square&logo=githubpages&logoColor=white)

[🏠 Home](../README.md) · [🎤 Presenting](PRESENTING.md) · [🏗️ Architecture](ARCHITECTURE.md) · [✅ Verification](VERIFICATION.md) · [📚 Data](../DATA.md) · [🕰️ Earlier studies](EARLIER-STUDIES.md) · [🤝 Contributing](CONTRIBUTING.md)

---

## 🌿 Work together on GitHub

1. Open the [browser editor](https://github.dev/KhaledSucceed/EVIDENCE-AI). Create a branch, make the edit and choose **Commit & Push**. Open a pull request and review the changed files together.
2. Use [the launch page](../index.html), [presentation text](../app/Studio/dive/inside/story/reading-room.mjs), [route](../app/Studio/dive/inside/core/route.mjs) and [controls](../app/Studio/dive/inside/review.mjs) for presentation changes. Run Python checks in a Python environment. Review the affected files against `SHA256SUMS` before updating the matching entries. A changed scientific input requires a new evidence check.
3. Once changes reach **main**, GitHub Pages builds the published version. Check [deployment status](https://github.com/KhaledSucceed/EVIDENCE-AI/actions) before refreshing the live site. A saved browser edit needs a push. ZIPs stay at the downloaded version. Update a clean local clone with `git pull --ff-only`.

Keep original photographs, course documents, personal information and private rehearsal files out of public commits.

## 🚀 Publishing

The publishing source is **main**. Keep proposals on branches and review them before merging. A saved local edit or an open pull request does not change the live website. The public links stay the same on future deployments.

## 🔐 Update the checksums

`SHA256SUMS` lists every tracked file, so any edit stops `check.py` until the list is updated. Review your changes and stage them first. Then run this from the repository root:

```sh
git ls-files -z ':!SHA256SUMS' | LC_ALL=C sort -z | xargs -0 shasum -a 256 > SHA256SUMS
```
