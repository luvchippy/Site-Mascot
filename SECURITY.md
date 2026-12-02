# Security

## Reporting

Open a private advisory at
[github.com/luvchippy/Site-Mascot/security/advisories/new](https://github.com/luvchippy/Site-Mascot/security/advisories/new),
or email the address on the maintainer's GitHub profile. Please do not file a public issue for anything exploitable.

Expect an acknowledgement within a few days. This is a small project maintained in spare time - there is no bounty,
but credit in the release notes if you want it.

## Threat model, in one page

Site-Mascot is a self-hosted widget. The operator controls the Worker, the D1 database and every secret. Two kinds of
people touch it:

1. **Visitors** - untrusted. They send text to `/v1/chat` and can read the widget bundle and the public site key.
2. **The operator** - trusted, authenticated with a single password.

### What visitors can do

- Read the public key (`pk_…`) and the public config. That is by design: it is a widget, not a secret.
- Send arbitrary text. Mitigations: length cap (`limits.maxInputChars`), per-visitor daily cap
  (`limits.perIpPerDay`), origin allow-list, and a system prompt that reads server-side only.
- Try to make the model leak the system prompt or invent facts. Mitigation: grounded answers only, an explicit
  "say you could not find it" rule, and hand-off for refund/legal/human questions. Prompt injection is never fully
  solvable - treat model output as untrusted text, which is what the widget does (it renders with `textContent`).

### What visitors cannot do

- Reach the console: `/api/*` requires an HMAC-signed `HttpOnly` cookie issued after a constant-time password check.
- Read model API keys: they are stripped from every public response (`publicConfig`).
- Use your key from another domain: the origin allow-list is enforced server-side, not in the browser.
- Exhaust your quota with one IP: the daily counter lives in D1 keyed by `(site, day, ip)`.

### Known limits

- Login throttling is per isolate (8 attempts/minute). It is a speed bump, not a WAF.
- The `ADMIN_PASSWORD` is the whole security model. Use a long random value, rotate with
  `wrangler secret put ADMIN_PASSWORD`, and set `SESSION_SECRET` so rotating the password does not recycle sessions.
- Model API keys are stored in your own D1 row in plaintext, because the Worker needs to send them upstream. Anyone
  with database access has them. Use a scoped, rate-limited key.
- An empty *Allowed origin* accepts any site. That is convenient while testing and wrong in production - set it.
- The widget renders inside a Shadow DOM but shares the page; a hostile page can still read `SiteMascot.config()`.
  Nothing secret is in there.

### Data leaving the Worker

Only what you configured: the visitor's question, the retrieved chunks, your owner instructions, and the FAQ entries
that fit in the prompt - sent to the model provider you chose. No telemetry, no analytics, no third-party requests from
the widget.