# Rule and pattern reference

An **Auto switch** profile is an ordered list of rules. For every request the
browser evaluates rules top to bottom; the **first match wins** and decides the
route (a proxy, Direct, or another profile). If nothing matches, the profile's
*Everything else* target applies.

Disabled rules (toggled off) and rules with invalid patterns are skipped
entirely. An invalid pattern is outlined red in the editor and never breaks the
other rules.

A regex that could backtrack catastrophically counts as invalid too. A
quantified group that itself holds a quantifier - `(a+)+`, `(.*)*` - is refused
with *Pattern is too complex (risk of catastrophic backtracking) - simplify it*,
and any source over 1,000 characters is refused outright. The same guard applies
to `/regex/` entries in an AutoProxy/GFWList rule list, where such a line lands
in the `N lines ignored` count with that reason spelled out. Rules are evaluated
on every request, so a pattern that could stall one is never compiled.

## Condition types

### Host wildcard

Matches against the request's hostname (case-insensitive).

| Pattern | Matches | Doesn't match |
|---|---|---|
| `*.example.com` | `example.com`, `www.example.com`, `a.b.example.com` | `notexample.com` |
| `example.com` | `example.com` only | `www.example.com` |
| `internal-*` | `internal-git`, `internal-db` | `git.internal` |

- `*` matches any run of characters; `?` matches exactly one.
- A leading `*.` is special-cased so it also matches the bare domain, and it is
  compiled to a fast suffix comparison rather than a regex.

### Host regex

A JavaScript regular expression tested against the hostname. It is unanchored
by default, so anchor it yourself:

```
(^|\.)example\.(com|net)$
^api\.
```

### URL wildcard

A wildcard tested against the full URL. A trailing `*` is implied, so a prefix
is enough:

```
https://example.com/api/
http://*/admin/*
```

> For HTTPS sites the browser only exposes the scheme and host to the proxy
> resolver, so path-based URL rules effectively behave as host-level rules on
> HTTPS.

### URL regex

A JavaScript regular expression tested against the full URL:

```
^https?://(www\.)?example\.com/
```

### IP / CIDR

Matches when the hostname is a **literal IPv4 address** inside the block:

```
10.0.0.0/8
192.168.1.0/24
203.0.113.7        (a single address, /32 implied)
```

Sockitt performs no DNS resolution while routing (it would slow every request),
so CIDR rules do not apply to domain names. IPv6 CIDR is not supported.

### URL keyword

A plain substring searched anywhere in the full URL. `tracker` matches
`https://cdn.example/tracker.js`. This is the cheapest condition of all.

### Host levels

Matches on how many dot-separated labels the hostname has: `example.com` has 2,
`a.b.example.com` has 4. The pattern is a count or a range, such as `2` or
`2-4`.

### Weekday and time of day

Route differently on a schedule.

- **Weekday** patterns: `mon-fri`, `sat,sun`, `fri-mon` (ranges may wrap the
  week; digits 0 to 6 with 0 = Sunday also work).
- **Time** patterns: `09:00-17:30`, and `22:00-06:00` which wraps midnight.

> The browser caches proxy decisions per URL for a short while, so a schedule
> boundary can take effect with a small delay on already-visited sites.

## Rule targets can be other profiles

A rule (or the *Everything else* default) can route to another Auto switch
profile, a rule list, or an **alias**, not only to a proxy or Direct. Aliases
are simple pointers: aim several rules at an alias, then retarget the alias once
to move them all. *Route via* leaves out any profile that would lead back to
this one, and the compiler independently resolves any cycle to Direct.

## Per-site override (temporary)

While an Auto switch profile is active, the popup's top section manages the
current site. It shows the permanent rule that matches, and lets you change its
pattern, retarget it or delete it outright - the same rule you would find in the
profile's table, so deleting a broad pattern like `*.example.com` stops routing
every site it covered, not only the one you are on.

Alongside that rule you can set an **Override**: an always-temporary rule for
the current site that takes priority over permanent rules, shows the matching
rule as *paused* while it is set, and is cleared when the browser restarts (or
when you press **End**). Overrides live in session storage and are never written
to your saved configuration.

Overrides are per site. Each site keeps its own: setting one leaves the
overrides on other sites in place, removing one leaves the rest, and the popup
shows only the override covering the site you are on. An override on
`*.example.com` covers its subdomains too, so it shows on `news.example.com`;
where two overrides cover one site, the one set first wins.

An override belongs to the window it was set in. Incognito windows can be given
their own profile (Settings → *Incognito windows use*, which needs Chrome's own
**Allow in Incognito** switch); those windows then drive separate proxy
settings, so each scope keeps its own overrides - set one in an incognito
window and regular windows never see it, and the reverse. An incognito window
set to *Same as regular windows*, or any incognito window when Sockitt has not
been allowed in incognito, has no scope of its own and uses the regular
overrides like any other window.

## Rule lists

A rule-list profile routes URLs matching an online (or pasted) list through a
chosen target. Two formats:

- **AutoProxy / GFWList**: `||domain`, `|https://prefix`, `/regex/`, plain
  keywords, `@@` whitelist entries, and `!` comments. Base64-encoded payloads
  (GFWList's distribution format) are decoded automatically.
- **Domain list**: one host or URL pattern per line. `example.com` matches that
  host exactly, `*.example.com` the host or any subdomain - `.example.com`, the
  hosts-file and adblock spelling, means the same - `ad*.example.com` is a
  host wildcard, and an entry containing `://` matches the start of the URL (a
  trailing `*` is implied). `@@` prefixes whitelist entries. A line starting with
  `#`, `;`, `!` or `[` is a comment, and `#` or `;` **after whitespace** starts a
  trailing one - a `#` with no space before it is left alone, so a URL fragment
  survives. A line that cannot be a hostname - one with spaces, a path, a port, a
  CIDR, or a non-ASCII character (use punycode: `xn--bcher-kva.example`, not
  `bücher.example`) - is counted as ignored and named under the field rather
  than compiled into a rule that could never match.

  **A path only discriminates on `http://`.** Chrome hands a PAC script the full
  URL for `http://`, but only `scheme://host/` for `https://` and everything
  else - it strips the path and query for privacy. So `https://cdn.example/px`
  can never match and is reported as ignored: match the host instead
  (`cdn.example`), or write `http://cdn.example/px` if the path is the point.

  This format is **not** SwitchyOmega's. Its conditions list (`[SwitchyOmega
  Conditions]`, `UrlRegex:`/`Keyword:`/`Ip:` prefixes, `!` bypass lines) is not
  supported; pasting one in is detected and called out in the editor.

### Making a domain list

1. **Profiles** → **New** → **Rule list**.
2. Under **Source**, set **Format** to *Domain list (one per line)*.
3. Paste the list into **List content**, or set a **URL** and press **Update now**.
4. Under **Routing**, pick where entries on the list go (*On the list, route via*)
   and where everything else goes (*Everything else, via*).
5. Switch to the profile, or point an Auto switch rule at it.

One entry per line; the common case needs no punctuation at all:

```
# A whole line, or after whitespace at the end of one
ads.example.com          # this host only
*.tracker.example        # the host and every subdomain
metrics*.example.net     # * and ? are wildcards
.hosts-file.example      # leading dot: the host and its subdomains
http://cdn.example/px    # a URL prefix; trailing * is implied
@@safe.example.com       # never match this one
```

The count under the *List content* title reports how it was read - `42 entries
parsed`, plus `3 lines ignored` if any line could not become a rule that can
ever match. Ignored lines are never compiled, so on a list that shows none
ignored, every entry is doing something.

Every ignored line is named under the field: its line number, the line as you
wrote it, and why it could not be read. Click one to select it in the field and
scroll it into view, so the fix starts where the problem is. The first 20
unreadable lines are listed; beyond that the panel ends with how many more there
are. The same panel appears for an AutoProxy list.

Whitelist entries always win, sending the URL to the profile's default target.

Auto-refresh needs a URL as well as an interval. Set the interval in hours - 0
turns it off, 720 is the ceiling, and a new list starts at 24 - and the URL's
host must allow cross-origin requests (`raw.githubusercontent.com` does), unless
Sockitt already has access to all sites. A pasted list never refreshes: pressing
**Update now** with no URL says *Set a URL first, or paste the list below* and
puts the cursor in the URL field. The editor says where the URL is fetched
through, and why a fetch failed.

Performance note: `||domain` entries compile into a single dictionary lookup, so
even a 6,000-entry GFWList costs roughly constant time per request.

## Bypass lists

Each proxy profile has a bypass list of hosts that connect **directly** even
when that profile is chosen (whether activated directly or via a switch rule).
One entry per line:

| Entry | Meaning |
|---|---|
| `<local>` | `localhost`, `127.0.0.1`, `[::1]`, `::1`, and any dotless hostname (`nas`, `router`) |
| `*.internal.example` | host wildcard, same semantics as above |
| `10.0.0.0/8` | IPv4 CIDR block |
| `printer.lan` | exact host |

An IPv6 literal has no dots either, but it is never local: sending `2001:db8::1`
direct would put a public address out unproxied, so only the loopback forms
above count.

## Order matters: a worked example

| # | Condition | Pattern | Route via |
|---|---|---|---|
| 1 | Host wildcard | `*.corp.example` | Direct |
| 2 | Host wildcard | `*.example.com` | Tokyo |
| 3 | IP / CIDR | `10.0.0.0/8` | Office |
| * | Everything else | | Direct |

`wiki.corp.example` hits rule 1 and goes direct even though rule 2 would also
have matched, because rule 1 sits above it. Drag rules by the grip handle to
change priority, or focus the handle and press `Alt+↑` or `Alt+↓`.
