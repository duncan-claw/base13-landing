# BASE13 Deployment

## Current deploy

- Repository: https://github.com/duncan-claw/base13-landing
- Hosting: GitHub Pages
- Pages source: `main` branch, repository root
- Canonical domain: `base13.ai`
- Contact form backend: `https://postie.duncanclaw.ai/submissions`
- Contact recipient: `mark@base13.ai` (changed from `mark@gr8ful.dev` on 2026-10-10; an
  autoforward rule on the mailbox copies enquiries on if wanted). Postie allows one
  recipient per site.

## Primary domain DNS

Registrar: GoDaddy (expires 2028-06-28). DNS host: **Cloudflare** (Free plan), migrated 2026-10-10.

- Cloudflare nameservers: `amir.ns.cloudflare.com`, `carol.ns.cloudflare.com`
- Cloudflare zone id: `7ba155cd2ba35910dbef29d7323b6ca1`
- Apex `A`/`AAAA` and `www` are **proxied** (orange cloud) since 2026-12-16, so the Cloudflare Worker
  `base13-agent-edge` (routes `base13.ai/*`, `www.base13.ai/*`) runs in front of GitHub Pages. It adds a
  Markdown version of each page for AI agents (`/index.md` or `Accept: text/markdown`), the matching
  `<link rel="alternate">`/`Link`/`Vary` headers, and a `Content-Signal` line in `robots.txt`. Nothing in this
  repo changes; the Markdown is converted from the live HTML. Source: `tools/agent-edge/` in
  duncan-claw/openclaw-agent-workspace. Other records remain DNS-only.
- Cloudflare serves the visitor certificate (Universal SSL, `base13.ai` + `*.base13.ai`); SSL mode is **Full**,
  so GitHub's origin certificate keeps working even if its renewal lapses behind the proxy.
- Rollback: set the apex `A`/`AAAA` and `www` records back to DNS-only and delete the two Worker routes.
- Cloudflare serves its own Universal SSL CAA set in addition to our `0 issue "letsencrypt.org"` record.

Records in the Cloudflare zone:

| Type | Name | Content |
|---|---|---|
| A x4 | `@` | GitHub Pages (below) |
| AAAA x4 | `@` | GitHub Pages IPv6 (below) |
| CAA | `@` | `0 issue "letsencrypt.org"` |
| CNAME | `www` | `duncan-claw.github.io` |
| MX | `@` | `1 smtp.google.com` (Google Workspace) |
| TXT | `@` | SPF `v=spf1 include:_spf.google.com include:secureserver.net ~all` |
| TXT | `@` | `google-site-verification=...` |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; adkim=r; aspf=r; rua=mailto:dmarc_rua@onsecureserver.net;` |
| TXT | `google._domainkey` | Google DKIM key (a TXT record, not a CNAME) |

The GoDaddy-only `_domainconnect` CNAME was intentionally not carried over.

Cloudflare's auto-scan found no records on zone creation, so records were added by hand
and verified with `dig` against both Cloudflare nameservers. Long DKIM TXT values must be
entered with no stray whitespace between the two 255-character strings.

Set `base13.ai` DNS at the registrar/DNS host to GitHub Pages.

A records for apex `base13.ai`:

```text
@  A  185.199.108.153
@  A  185.199.109.153
@  A  185.199.110.153
@  A  185.199.111.153
```

IPv6 records (added in the Cloudflare zone):

```text
@  AAAA  2606:50c0:8000::153
@  AAAA  2606:50c0:8001::153
@  AAAA  2606:50c0:8002::153
@  AAAA  2606:50c0:8003::153
```

`www` record:

```text
www  CNAME  duncan-claw.github.io
```

## Redirect domains

Redirect these domains permanently to `https://base13.ai`:

- `base13.co`
- `base13.io`
- `base13.com.au`
- `www.base13.ai`
- the `www` variants of the redirect domains

**Current implementation (verified 2026-10-10): GoDaddy domain forwarding, DNS stays at GoDaddy.**

- `base13.co`, `base13.io`, `base13.com.au`: http and https both return `301 -> https://base13.ai/`
  with GoDaddy-issued certificates (valid to 2027-01-14).
- `www.base13.co` and `www.base13.io` redirect the same way.
- `www.base13.com.au` was missing; a `www` CNAME to `base13.com.au` was added 2026-10-10.
  HTTP redirects; HTTPS was still waiting for GoDaddy to issue a certificate for that
  hostname at the time of writing. Re-check with `curl -I https://www.base13.com.au/`.
- Forwarding is root-only: deep paths such as `base13.co/about` return 404 rather than
  redirecting to `base13.ai/about`. Acceptable while the site is a single page.
- These domains send no mail. Optional hardening: TXT `v=spf1 -all` on each, plus
  `_dmarc` `v=DMARC1; p=reject;`.

Decision: do not move these three to Cloudflare for now. Revisit only if path-preserving
redirects are needed (Cloudflare Bulk Redirects to `https://base13.ai/$1`, each zone
needing its own NS flip and proxied records).

## Postie allowed origins

Postie Website 5 ("BASE13") has these allowed origins configured:

- `https://www.base13.ai`
- `https://duncan-claw.github.io`
- `http://localhost:4173`
- `http://127.0.0.1:4173`

Postie also always allows `https://<domain>` and `http://<domain>` from the Website's own
domain (`base13.ai`), so the apex works without being listed.

If a secondary domain ever serves the form directly rather than redirecting first, add that origin to Postie before launch.

## Live test checklist

After DNS propagates:

1. Open `https://base13.ai`.
2. Confirm SSL is valid.
3. Submit a real contact form test.
4. Confirm success state on the site.
5. Confirm message delivery to `mark@gr8ful.dev`.
6. Confirm secondary domains 301/302 redirect to `https://base13.ai`.

## Live status — 2026-06-30

- `https://base13.ai/` is live on GitHub Pages.
- GitHub Pages status: built.
- HTTPS is enforced.
- `http://base13.ai/` redirects to HTTPS.
- `https://www.base13.ai/` redirects to `https://base13.ai/`.
- Live-origin Postie honeypot smoke test returned HTTP 200.

## Live status — 2026-10-10

- DNS moved from GoDaddy to Cloudflare (nameservers `amir`/`carol.ns.cloudflare.com`);
  `.ai` registry publishes the new delegation, public resolvers following as their cache
  (TTL 3600s) expires.
- Site, HTTPS, http->https and `www` -> apex redirects verified before and after.
- Postie accepts submissions from the live origin and delivers via Mailtrap
  (`live.smtp.mailtrap.io`, sender `postie@duncanclaw.ai`). A test to `mark@base13.ai`
  was received.
- Postie runs on the zenbook behind a Cloudflare Tunnel (moved 2026-09-27).
