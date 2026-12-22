# SoryOS APT workspace

This repository contains the SoryOS APT tooling and the deployed download
gateway. It does not replace the existing `apt/` application catalog. Package
names and versions stay as published by LordOS so existing SoryOS dependencies
remain compatible.

## Hosting and package routing

- APT metadata and the public archive key belong on the separate GitHub Pages
  site (`soryos-apt-pages`).
- Ordinary `.deb` files are published as immutable GitHub Release assets.
- `lordos-llm-qwen3-1.7b` and `lordos-llm-qwen3-4b` stay at their current
  LordOS APT download paths for now.
- A Cloudflare Worker provides one APT base URL. Relative `Filename: pool/...`
  requests for ordinary packages redirect to GitHub Release assets; requests
  for the two Qwen packages redirect to `https://lordos.org/apt/pool/...`.
  Thus APT does not add LordOS as a second repository or take ordinary updates
  from it.

The Worker streams signed metadata from GitHub Pages and redirects package requests;
it does not buffer package bodies. It is deployed at
`https://soryos-apt-gateway.soryos621.workers.dev/`. The **Test and deploy SoryOS
APT gateway** workflow runs unit tests and a Debian 13 integration check on each
push. The integration check verifies the signed index with APT and installs
`lordos-hwdata` through the gateway. Manual deployments from `main` require the
repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Upstream inventory and transfer

`metadata/lordos-upstream-inventory.json` records package names, versions,
architectures, dependency fields, relative paths, sizes and SHA256 values from
LordOS's stable indexes. Refresh it with:

```sh
node tools/import-lordos-inventory.mjs
```

The importer verifies LordOS `InRelease` using the checked-in public keyring
and checks each `Packages.gz` against the signed SHA256 list. The explicit
`--allow-unverified-index` switch is only for disposable planning data.
`--base-url <https-url>` imports another signed APT index (default
`https://lordos.org/apt/`), for example the snapshot already published on the
Pages site.

Review the ordinary package transfer plan:

```sh
node tools/mirror-lordos-packages.mjs
```

Downloads are checksum verified and resumable. Add `--download` to copy the
indexed package files under `pool/`; the two Qwen packages are excluded by
default. `--package <name>` limits the plan to one package. Use
`--include-upstream-exceptions` only for an explicit Qwen mirror test.
Production downloads require `signatureVerified: true` in the inventory.

Create the Pages-side release asset map only after refreshing a verified
inventory and creating the GitHub Release containing the listed assets:

```sh
node tools/make-asset-map.mjs --owner SoryOS-org --repo soryos-apt --tag mirror-2026-12
```

The map generator excludes both Qwen packages and rejects files at or above
GitHub's 2 GiB per-asset limit. The tag must identify an immutable release.
Future package versions should be uploaded to a new immutable release and the
asset map updated to point each `Filename` to the release containing it.

To publish the current verified package mirror, run the manual workflow
**Publish verified LordOS package mirror** in this repository and supply a new
release tag. It verifies the LordOS `InRelease` signature using
`keys/lordos-archive-keyring.gpg`, mirrors every non-Qwen package file into a
draft release, checks each size and SHA256, and publishes the release only when
all assets match. A failed run leaves the release as a draft so the workflow
can resume without overwriting already verified assets. The transfer is about
13.8 GiB for the current captured package set and can take several hours.

Packages rebuilt by SoryOS use a separate immutable release in this repository.
Run **Publish SoryOS-built Debian packages** with the SoryOS build release tag
and a new `soryos-local-*` tag. The workflow validates the package names and
architectures, then publishes those `.deb` assets here. Run the Pages metadata
workflow with that package release tag so the SoryOS suite indexes the new
versions and its asset map serves the files from this repository. The existing
LordOS mirror release stays intact; the two Qwen model packages continue to
use LordOS URLs.

## Local repository prototype

```sh
node tools/repo.mjs build --suite stable
node tools/repo.mjs verify --suite stable
node tools/repo.mjs sign --suite stable --key YOUR_SIGNING_KEY_ID
node tools/repo.mjs verify --suite stable --keyring /path/to/public-keyring.gpg
sh tests/local-repo.sh
node --test tests/worker.test.mjs
```

`repo.mjs` creates normal APT metadata over `.deb` files in the local `pool/`.
Private signing keys and generated package files must remain outside Git. The
fixture tests validate local index generation, and the Worker tests validate
routing and metadata forwarding. The CI `apt-integration` job runs `apt update`
and installs `lordos-hwdata` inside Debian 13 through the deployed gateway.

## GitHub Pages metadata

The mirrored package payloads are published in the immutable release
`apt-mirror-2026.12.17-1` in `SoryOS-org/soryos-apt`; SoryOS-built updates use
their own `soryos-local-*` releases in the same repository. The separate public
`SoryOS-org/soryos-apt-pages` repository deploys the signed upstream `InRelease`
and every metadata file it covers (package indexes, release notes, featured
banner and source indexes), the public LordOS archive keyring, the SoryOS
signed `soryos-stable` suite and an asset map after verifying every published
Release asset against the signed package SHA256 values. Rerun **Publish SoryOS
APT metadata to GitHub Pages** after publishing each new package release.

`metadata/upstream-aux/stable/` holds the checksum-verified auxiliary files of
the immutable `stable` snapshot (release notes, featured banner, source
indexes) that were not part of the original Pages deployment. The Pages build
uses them only when the chosen `--base-url` does not serve a signed file, and
always checks every file against the pinned `InRelease`. SoryOS release notes
for the `soryos-stable` suite live in `metadata/soryos-release-notes/` and are
merged with the upstream notes before signing.

The `stable` indexes retain LordOS's archive signature and package metadata.
The checked-in inventory is planning data (`signatureVerified: false`);
publishing refreshes it and verifies the signature in GitHub Actions.
GitHub Pages serves metadata; the Worker routes package downloads by
`Filename`. SoryOS installations use the `soryos-stable` suite signed by the
SoryOS archive key and configured by the `lordos` package.

The root `apt/` directory remains the existing third-party application
catalog. This `soryos-apt/` directory is the planned Debian package repository
tooling. The LordOS source checkout and local branding/build changes remain
preserved.

## Website source

The editable source for the public APT Pages website lives in [`site/`](site/):
French and English home pages, user guides, shared CSS, and logo assets. Edit those
files in this repository. The `soryos-apt-pages` deployment workflow copies this
directory into the generated Pages artifact after building the signed metadata,
so the generated archive indexes and keys are preserved.
