# SoryOS APT Pages

Public site and metadata origin for the SoryOS Debian APT archive:
<https://soryos-org.github.io/soryos-apt-pages/>.

## Site structure

- `index.html`: French landing page and quick setup.
- `docs/index.html`: French user and maintainer guide.
- `en/`: English landing page and guide.
- `assets/`: shared styles and SoryOS logo artwork.
- `dists/` and `keyrings/`: generated during publication; do not commit generated archive metadata here.

The site is the signed metadata origin. Clients configure the APT gateway as their source URI:

```text
Types: deb
URIs: https://soryos-apt-gateway.soryos621.workers.dev/
Suites: soryos-stable
Components: main
Signed-By: /etc/apt/keyrings/soryos-archive-keyring.gpg
```

Ordinary `.deb` assets are hosted in immutable releases of `SoryOS-org/soryos-apt`. The large `lordos-llm-qwen3-1.7b` and `lordos-llm-qwen3-4b` packages remain at their LordOS package paths and are routed by the gateway. See the [user and maintainer guide](docs/index.html) for key fingerprint, setup, trust model, updates, and troubleshooting.

## Publishing

The `Publish SoryOS APT metadata to GitHub Pages` workflow fetches and verifies the upstream package metadata, maps immutable release assets, optionally merges a SoryOS-built package release, signs the `soryos-stable` suite (including merged release notes), and deploys the Pages artifact. It also copies the editorial site (`index.html`, `assets/`, `docs/`, `en/`) into that generated artifact. Preserve that copy step when editing the workflow.

Run the workflow after publishing new package assets. Use the matching immutable mirror release tag for `release_tag`; provide a `soryos-local-*` tag as `package_release_tag` when publishing locally rebuilt SoryOS packages. Workflow signing secrets are configured in GitHub Actions and must never be placed in this repository.

The generated `dists/` and `keyrings/` are deployment outputs. The signing key stays in the configured GitHub Actions secret; only the public keyring is deployed. APT suite `soryos-stable` is signed by SoryOS key fingerprint `395D D88C 70AA 76ED 36E4 240F 318A 9977 9827 07F9`. The retained `stable` suite is upstream LordOS-signed compatibility metadata.
