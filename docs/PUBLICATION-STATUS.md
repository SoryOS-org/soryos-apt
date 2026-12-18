# SoryOS package publication status

The project repository is `https://github.com/SoryOS-org/SoryOS` and the APT
source/tooling repository is `https://github.com/SoryOS-org/soryos-apt`.

The public Pages metadata site is `https://soryos-org.github.io/soryos-apt-pages/`
and its source repository is `https://github.com/SoryOS-org/soryos-apt-pages`.
The **Publish SoryOS APT metadata to GitHub Pages** run
[#50035664142](https://github.com/SoryOS-org/soryos-apt-pages/actions/runs/50035664142)
completed successfully on 2026-12-17. It deploys the signed indexes, public
keyring, and asset map for the package Release:
`https://github.com/SoryOS-org/soryos-apt/releases/tag/apt-mirror-2026.12.17-1`.

The Cloudflare Worker gateway is not deployed. Pages is a static host and
cannot redirect APT's relative `pool/...` requests to the Release assets, so
the Pages URL must not be used as the APT base URI. The **Test and deploy
SoryOS APT gateway** workflow in this repository runs both tests on each push.
Manually dispatch it from `main` after configuring repository secrets
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; it deploys only after the
tests pass and prints the `workers.dev` URL.

The current ISO source file, `packaging/apt/lordos.sources`, still points to
`https://lordos.org/apt`. Keep it until the gateway is deployed and a real
`apt update` plus package download/install test succeeds through it. The index
signature remains LordOS's signature. The two Qwen model packages continue to
download from LordOS; other package payloads map to SoryOS GitHub Releases.
