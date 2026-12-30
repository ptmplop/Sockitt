import { el } from '../shared/ui';

/**
 * What changed, for the person it changed for.
 *
 * One entry per minor series rather than per tag. 1.8 alone shipped thirty
 * releases, most of them a single control moving a few pixels, and a list that
 * long tells you less than a short one — the reader wants to know what is
 * different since they last looked, not to audit the repository. So each entry
 * summarises a series, in the words someone using Sockitt would use, and drops
 * the ones that only moved build scaffolding.
 *
 * Add to the TOP when you cut a release. Keep it to a few lines; if an entry
 * needs a paragraph, it probably belongs in the documentation instead.
 */
interface Release {
  /** First tag in the series, e.g. '1.8.0'. */
  from: string;
  /** Last tag, when the series ran to more than one release. */
  to?: string;
  /** Human date, or a range when the series spanned days. */
  date: string;
  /** One line naming the theme — what this series was about. */
  title: string;
  notes: string[];
}

const RELEASES: Release[] = [
  {
    from: '1.30.0',
    date: '30 December 2026',
    title: 'Maps that fit the window',
    notes: [
      'A finishing pass over the whole interface. Every tab, setting and button is where it was.',
      'The maps fit their window. With six or more rules, or in a narrower window, the lines ran off the right-hand edge and took the destinations’ names, tab counts and Test buttons with them. Now the spacing closes up first; if that is not enough, All requests moves under the start of its line and tab counts go under the names; and only then do the last rules share one junction. An Auto switch’s own map and rules table fit too.',
      'Things line up. Fields, buttons and tables end on the page’s edge, names and addresses on one row share a baseline, and on the Overview the tab counts and Test buttons stand in columns of their own.',
      'In the popup, this site’s rule and its override share one set of columns, and while an override is on, the rule it pauses is written in them too.',
      'The ✕ that deletes a rule is always at the end of its row, instead of appearing when you point at it.',
      'Every time is on a 24-hour clock, whatever the browser’s language, and the Overview and the error log now agree on when a proxy last failed.',
      'Pressing Enter on Test or Update now keeps your place on the page; the keyboard’s focus used to be lost while the button worked.',
    ],
  },
  {
    from: '1.29.0',
    date: '19 December 2026',
    title: 'WebRTC stays inside the proxy',
    notes: [
      'WebRTC protection, in Settings › Behaviour. Chrome’s proxies carry web pages but not WebRTC, which finds your address by asking a server directly - so a page you reached through a proxy could still learn the address the proxy hides, and IP-check sites reported a WebRTC leak. With it on, while your traffic goes through a proxy, WebRTC sends nothing outside it and pages see only the proxy. Direct and System leave WebRTC alone.',
      'It asks once for permission to change privacy-related settings. The line under the switch says what Chrome reports: In force, Standing by while nothing is proxied, or Overruled when another extension holds the same setting. Calls in the browser can fail or stutter while it is in force.',
      'Incognito windows with a profile of their own are protected by their own route, and a backup or synced setting that arrives without the permission is listed under Needs your OK with an Allow button.',
      'Declining a permission in Settings no longer shows Saved over the message saying why the switch stayed off.',
      'In a narrow window, a field you reach with Tab in an Auto switch’s rules table scrolls fully into view, instead of leaving its end and its focus ring cut off at the table’s edge.',
    ],
  },
  {
    from: '1.28.0',
    date: '15 October 2026',
    title: 'The sock, redrawn',
    notes: [
      'Sockitt has a new logo. It is the same violet sock bent into an S, drawn flat and crisp: the shading, the ribbing and the speed lines are gone, and the cuff, heel and toe are knitted in a darker trim.',
      'In the dark theme the trim turns lavender, so the heel and toe no longer disappear against a dark page. The mark at the top of the popup and the options page follows your Theme setting.',
      'When no profile is active, the toolbar shows the new sock on a white tile, which stays clear on a dark toolbar too. The store listing’s icon and images use it as well.',
    ],
  },
  {
    from: '1.27.0',
    to: '1.27.2',
    date: '14 October 2026',
    title: 'Every route drawn as a line you can follow',
    notes: [
      'Sockitt’s own words use a plain hyphen where they used a long dash, everywhere from the toolbar’s tooltip to the docs and these notes. The extension is now called Sockitt - Proxy Switcher.',
      'A rule list’s editor says where its URL is fetched through, under the URL field - “Fetches go through Home VPS - rule 3 in Office routing, the active profile”. A list is fetched like any other request, so it goes wherever the active profile sends its host; only System hands it to your operating system’s proxy settings. The line also warns when a proxy’s sign-in isn’t allowed yet, when another extension holds the proxy, and when a list decides its own address.',
      'When Update now fails, it says why, under the button: the server’s answer (404 Not Found, 403…), a proxy that could not be reached or wouldn’t open a tunnel, a proxy sign-in Sockitt isn’t allowed to answer, a server that sent the list without letting extensions read it, an error page, or no answer at all. It used to say “Failed to fetch” for nearly all of them, and a server that never answered left the button on “Updating…” for good; it now gives up after 60 seconds.',
      '“Another extension is controlling the proxy” tells the truth. Chrome gives the proxy to the most recently installed extension that sets one, so no extension can take it back - and “Take back control” never could. Its replacement, Show which extension, opens Chrome’s own proxy setting, which names it and turns it off; Sockitt’s routes then apply again on their own. The warning and the toolbar’s red ! now follow a takeover even when Sockitt has applied nothing - and clear again when it ends, even if Sockitt was asleep - and they still show after Sockitt is turned off and on again. While another extension holds the proxy, its proxy’s failures are no longer reported as Sockitt’s, and per-tab route badges step aside. A proxy another extension sets for incognito windows alone no longer reads as a takeover of every window.',
      'Guard proxy control is gone: it re-applied Sockitt’s settings when another extension took over, which Chrome never lets win.',
      'Sockitt has been redesigned around one idea: colour means route. A profile’s colour is the line its traffic runs on - on the Overview’s map, beside its name in every list, in the activity log and in the popup - and everything that is not a route is graphite and white. Status is always an icon and a word.',
      'The Overview draws the active profile as a track map. Requests enter on the left; each rule is a numbered junction, in the order rules are tried, and a request that matches leaves onto its destination’s line. Overrides set from the popup are a pinned junction ahead of rule 1, a proxy’s bypass list is a diamond onto Direct, and a rule that is off is dashed. Paste an address into Trace a URL and the map lights the path that one request would take, with a sentence saying which rule takes it.',
      'A bar across the top replaces the sidebar - Overview, Profiles, Activity, Inspector, Settings, Docs - with the active profile on its right, switchable from any page. Profiles have a page of their own: the list beside the editor, and a New menu. Every editor opens on a small map of that profile, and an Auto switch’s rules are a numbered table that matches it: point at a rule and its junction lights up.',
      'Activity brings the network monitor and the proxy-error log together. Each request shows the line it took and how it was decided - rule 2, default, override, bypass - and a bar shows the mix of routes. Open a request to see its track, why it went where it did, what came back, and to test its proxy or follow it in the Inspector.',
      'The popup is one column now. On top, the tab you are on, drawn as a strip of track - the junction that decided it and the line it leaves on - with the reason underneath; then this site’s rule and override as two compact rows; then every profile, numbered, so the keys 1 to 9 switch without the mouse. Past a dozen profiles a filter appears. From a plain proxy, New auto switch opens Sockitt on a new one, ready to fill in.',
      'The Inspector draws the full map of whichever profile you start from, lights the path, and writes out every step to where the request lands.',
      'Settings are grouped - Switching, Behaviour, Appearance, Sync, Backup - and anything waiting for your permission is listed at the top under Needs your OK, and counted on the Settings tab, rather than repeated as a banner on every page. Export, import and reset have moved into Backup.',
      'A Theme setting: match the system, or keep Sockitt light or dark. It is kept on this device only and never synced.',
      'Every profile colour is adjusted for contrast in both themes, so a mint or an amber profile stays legible: lines are drawn at 3:1 or better against the page, and names in their own colour at 4.5:1.',
      'New typefaces - Archivo for the interface and IBM Plex Mono for anything you might paste - both shipped inside the extension, so nothing is fetched to show them.',
    ],
  },
  {
    from: '1.26.0',
    to: '1.26.1',
    date: '13 October 2026',
    title: 'A new look, with the route at the top of the Overview',
    notes: [
      'An override belongs to the site you set it on. The popup showed it on every other tab as well, as though it covered them, and the only way to give a second site an override was to remove the first. Each site keeps its own now: the popup shows an override only on a site it covers, and removing one leaves the others in place.',
      'A double-click on the popup’s ✕, Set or Add rule buttons counts once. Each is replaced by its opposite in the same place, so the second click used to undo the first: double-clicking ✕ on an override removed it and then set a new one through the first proxy in the list, and on a rule it left a new permanent rule behind.',
      'Sockitt has been redrawn. Every page keeps its layout - each control is where it was - but both the options page and the popup are set in the logo’s own colours now: a light frame with the work on one white sheet, the sock’s violet for whatever is selected, and its deep shadow for the one main action on a page. Text is DM Sans, and addresses, patterns and timings are JetBrains Mono, whose zero carries a dot, so it can never be mistaken for the letter O in an IP. Both typefaces ship inside the extension; nothing is fetched to show them.',
      'The Overview opens on the route itself: the active profile at full size, the path its traffic takes drawn as a line in that profile’s colour, and the exit address beside it. Below it, cards that sit side by side share one surface, and a routing map three profiles deep gets the full width instead of being shrunk to fit.',
      'The route line dashed the wrong link. The link into an Auto switch profile is always taken - it is the link out of it, decided request by request, that depends on the page - and that is the one drawn dashed now, the way the documentation always described it.',
      'Every page opens on its title, and a profile’s editor is headed with the profile’s name. Warnings about missing permissions sit under the title as one panel, each led by an icon and set as plain text, rather than three lines of bold amber stacked above the page.',
      'Status is said in words and icons rather than badges and coloured dots - Routing, Proxy failing, Active, Loading, Incognito - and nothing moves while you are not doing anything: the Overview no longer replays its map and health ring every time it refreshes.',
      'The Overview keeps your place: when it refreshes - every 30 seconds, and whenever a failing proxy reports - keyboard focus stays on the control you were on. Profiles on the routing map show when they are focused, and screen readers can reach them.',
      'In the popup, a rule that a temporary override is standing in for says “overridden” and stays readable, instead of fading to a grey that was hard to make out; System gets a route line like every other profile; and a long profile list opens with the active one in the middle.',
      'Narrow windows hold together: the route line shortens long names instead of running out of its band, the tab breakdown wraps under its ring, the network monitor keeps every column at 1280px, and initials on blue and red profiles are dark enough to read.',
    ],
  },
  {
    from: '1.25.0',
    to: '1.25.2',
    date: '6-7 August 2026',
    title: 'A route badge that is always about the page in front of you',
    notes: [
      'This page said the route badge needs the “tabs” permission. It needs “webNavigation” as well - which the Settings toggle beside it had been saying since the badge started watching for navigations, so the two disagreed about the one thing you would come here to check.',
      'The badge changes the moment a page starts loading, not when it finishes. Chrome reports a navigation only once it commits, so a site that hangs - which is exactly when you look at the toolbar to ask why - made no report at all, and the badge went on naming the previous page’s profile for as long as the load took to give up. Sockitt now watches for the navigation starting. This needs the optional “webNavigation” permission; Chrome asks for “Read your browsing history”, which is word for word what the badge’s existing permission already asked for, so there is no new warning to accept. If you already had the badge switched on, Settings offers the grant - until then the badge behaves as it did before, right on every page that loads.',
      'The per-tab route badge is repainted in every window, not only the one you changed the profile from. Chrome announces nothing when focus merely moves between windows - it only reports a change of tab WITHIN one - so every other window kept the initials of a profile that had stopped routing it, and kept them until that tab happened to be reloaded. Every window’s open tab is repainted on a change now, and bringing a window to the front repaints its own.',
      'A proxy failure no longer freezes the badge on the last route it read. While a failure was live the badge stopped being updated but stayed on screen, so it went on naming a profile for pages that had since changed - and because a tab’s own badge covers the browser-wide one, it also hid the red error mark it was meant to be leaving visible. The badge now steps aside for as long as the failure lasts, and comes back when it clears.',
      'Rules that depend on the time of day or the day of the week move the badge when their window opens and closes. The route itself always changed on the clock, but the badge only ever changed when something else happened to redraw it - so a rule that ended at 17:00 could go on naming its profile for the rest of the evening. Sockitt now wakes at the boundary, and only for profiles that actually carry such a rule.',
      'A site your proxy’s bypass list sends direct reads DIR in grey, rather than DIR in that proxy’s own colour - which was the one combination that looked like the page was going through it.',
      'Switching the badge off clears the badges it left behind, and so does withdrawing the “tabs” permission it runs on. Both used to leave the last route painted on every tab you had not visited since, with nothing left running that would ever clear it.',
    ],
  },
  {
    from: '1.24.0',
    date: '6 August 2026',
    title: 'What Sync actually needs, and what it will overwrite',
    notes: [
      'The Sync setting says what it depends on. It rides on your browser’s own sync rather than any Sockitt server, so it reaches nothing at all unless the browser itself is syncing - and every browser arranges that differently: Chrome through a Google account, Brave through a sync chain you join with a code or QR. It is per browser, too, so Chrome reaches your other Chromes and Brave your other Braves, never each other, even on the same machine.',
      'A browser with no sync of its own accepts everything Sockitt writes and keeps it locally forever. There is no error to raise and nothing on the page looks wrong, so a machine that never receives anything is worth checking there first - which the setting now says, rather than leaving it to be worked out.',
      'A warning covers the two ways turning Sync on can lose work. Where a configuration is already synced, this machine adopts it and its own is replaced. Where nothing is synced, this machine’s configuration becomes the shared one and every other machine with Sync on takes it - so setting a machine up with Sync off and switching it on afterwards can overwrite the rest. Switch Sync on first, then make your changes. Turning Sync off deletes the shared copy; every machine keeps what it has.',
      'The documentation covers the same ground in full: how to set each browser up and where the switches are, what never travels, when Sockitt pulls, and what turning Sync off deletes. The setting links straight to it.',
    ],
  },
  {
    from: '1.23.0',
    date: '1 August 2026',
    title: 'Rule lists stop offering what they cannot do',
    notes: [
      'A rule list you pasted has no address to fetch from, and the Overview used to put a greyed-out “Fetch now” beside it with the reason hidden in a tooltip - which only ever reaches a mouse. The button now reads “Add URL” and opens the list, where the field is. Lists that do have a URL are unchanged.',
      'A pasted list no longer claims it updates every 24 hours. Every rule list is created with that interval, and the Overview was reading it on its own - so a list with nowhere to fetch from advertised a schedule, drew a freshness bar, and eventually turned amber for being overdue. It reads “pasted · no auto-update” now, which is what was happening all along.',
      '“Update now” in the rule-list editor puts the cursor in the URL field when there is no URL yet, instead of being greyed out or answering with a message and leaving you to find it.',
    ],
  },
  {
    from: '1.22.0',
    date: '1 August 2026',
    title: 'When an update is waiting',
    notes: [
      'Sockitt says when a new version has been downloaded but not yet swapped in. Chrome only replaces an extension while it is idle, and Sockitt wakes for rule lists, for proxy errors, and every time the popup opens - so a release can sit downloaded and unapplied for days while the store and the browser both consider it delivered. A banner on the options page names the version waiting, the version this window is running, and how long it has been there. Restarting the browser finishes it.',
      'Sockitt does not apply the update itself. Chrome offers a way, but the moment Sockitt chose would sooner or later be the middle of a connection test - and a test holds the live proxy configuration and puts it back when it finishes. A restart timed by Sockitt could leave the test’s proxy carrying your traffic with nothing left running to restore it, so the restart stays yours.',
    ],
  },
  {
    from: '1.21.0',
    to: '1.21.5',
    date: '30-31 July 2026',
    title: 'Incognito windows say what they are',
    notes: [
      'The prompt to allow Sockitt in incognito says why it can only take you to the switch rather than flip it: Chrome gives no extension any way to grant itself incognito access, by design. The button opens Sockitt’s own details page, and the toggle there is yours.',
      'The icon shows the plain Sockitt mark while Sockitt is not pinned to the toolbar. Unpinned, it is only ever seen in Chrome’s puzzle-piece menu, and that menu reads the icon once when it opens and never again - so it could show a profile that has since changed, or the profile of a window you are not in. Nothing an extension can do makes it current, so it now says nothing rather than something that might be wrong, and a banner on the options page explains it. Pin Sockitt and the icon names the profile of whichever window it sits above, incognito included.',
      'The incognito toolbar icon held only until you went somewhere. Chrome drops a tab’s own icon when a navigation commits, and the icon underneath is the browser-wide one - so the first page you opened put the regular profile’s mark back over an incognito window. It is redrawn as each page commits now, the same way the per-tab route badge already was.',
      'The incognito setting says whether Chrome is actually letting Sockitt near incognito, and names the switch - Extensions › Sockitt › Details › Allow in Incognito - with a button that opens that page. It used to mention the requirement only when it was missing, and by replacing the description of what the setting does; whoever had it granted was never told what the setting depends on. Choosing a profile without that access now raises the same warning banner as any other setting that is on but inert.',
      'With an incognito profile set, an incognito window used to show the toolbar icon of the profile your REGULAR windows were on while its own traffic went somewhere else entirely. The icon over an incognito window is now that window’s profile, and so is the tooltip.',
      'The popup opened in an incognito window is about that window: it reads out the incognito profile, and picking a profile there sets the incognito one instead of quietly changing the windows you were not looking at. A row at the top puts it back to following your regular profile, and an ‘Incognito’ mark says which window you are in.',
      'Overrides set in an incognito window stay in incognito windows - they used to be the same temporary rules the regular scope was using, so a route chosen in one carried into the other. The per-tab route badge and “reload tab after switching” answer for the incognito scope now too.',
      'The exit-IP line does not run in an incognito window. It could only ever have measured the regular route, so it says where it applies rather than reporting a reading that belongs to another window.',
    ],
  },
  {
    from: '1.20.0',
    to: '1.20.2',
    date: '29 July 2026',
    title: 'A lighter sidebar',
    notes: [
      'The monitor\u2019s columns size themselves to the panel rather than the window, so the URL - the column you read the log for - is no longer squeezed to nothing inside a narrower pane, and the headings no longer wrap when a column drops out.',
      'Turning the network monitor on made the worker log a permission error on every start. It asks for one more permission now - one it never uses - because Chromium ties it to the one that answers proxy authentication, and granting them apart broke that.',
      'The documentation, the README and the privacy policy have caught up with the last few releases: the network monitor is described in all three, and the policy no longer says request-observing access is only ever used for proxy authentication.',
      'Create is one row that opens when you want it, sitting under Overview - it used to be a heading and four permanent rows at the foot of the sidebar, most of a screen of navigation spent on something you do rarely and placed as far from where you start as the sidebar allows.',
    ],
  },
  {
    from: '1.19.0',
    to: '1.19.2',
    date: '29 July 2026',
    title: 'The network monitor',
    notes: [
      'The monitor can be stopped, and stays stopped. There was no way to end a recording short of closing the page - and pausing it did not survive stepping over to another page and back, which quietly started it again. Stop now detaches the listeners rather than ignoring what they report, and the choice is remembered.',
      'The list could not be scrolled while requests were arriving - it was rebuilt on every one of them, and a rebuilt list has no memory of where you had scrolled to. It keeps its place now, and new rows arriving above do not drag the rows you are reading out from under you.',
      'A new page in the sidebar: every request the browser makes while you have it open, and which profile your rules route each one through. Where the Route inspector answers for one URL you type, this answers for everything a page actually asks for - including the subresources that never reach the address bar.',
      'It records only while the page is open, and only in that page. Nothing is written to disk, closing the tab discards the log, and leaving the page stops the recording. It asks for permission to observe requests the first time you open it, and nothing else in Sockitt uses that permission.',
    ],
  },
  {
    from: '1.18.0',
    to: '1.18.2',
    date: '28 July 2026',
    title: 'This page',
    notes: [
      'What you are reading: every release since the first, grouped by series rather than listed patch by patch. One click from the top of the Documentation page.',
      'The route on the Overview was losing its space to the exit IP beside it - an IPv6 address pushed two of the three chips off the end of the console entirely. The route keeps its width now, and a long address wraps at a group boundary instead of over its neighbour.',
      'Switching profile while the exit IP was still being measured left the previous proxy’s address on screen under the new profile’s name. A switch now supersedes the measurement in flight rather than waiting behind it.',
      'The Overview’s session card is called Profile timeline, which is what it draws.',
    ],
  },
  {
    from: '1.17.0',
    to: '1.17.3',
    date: '28 July 2026',
    title: 'A routing map you can trust',
    notes: [
      'The routing map drew no line at all between two profiles that sat on the same row, so a rule you had just added could look like it had never been added. Fixed, along with two other ways the map disagreed with the configuration behind it.',
      'The profile switcher on the Overview could not be used while a proxy was failing - the dropdown shut as fast as it opened, which is exactly when you want to switch away. It stays put now.',
      'Rule lists name the lines they ignored and why, instead of only counting them.',
    ],
  },
  {
    from: '1.16.0',
    to: '1.16.4',
    date: '28 July 2026',
    title: 'The Overview',
    notes: [
      'A landing page for the options tab: the live route and its exit IP, a map of how your profiles feed into each other, a health check with one-click fixes, and where your open tabs are actually going.',
      'Profiles are switched from a dropdown rather than a row of pills, which stayed one control however many profiles you keep.',
    ],
  },
  {
    from: '1.15.0',
    date: '28 July 2026',
    title: 'Large lists stay fast',
    notes: [
      'Rule lists parse in linear time, so a subscription with tens of thousands of entries loads without stalling the page.',
      'Entries that could never match are no longer counted as rules.',
    ],
  },
  {
    from: '1.14.0',
    to: '1.14.1',
    date: '28 July 2026',
    title: 'A list readout that keeps up',
    notes: [
      'The rule-list summary recomputes as you type, rather than standing by a verdict from before your last edit.',
      'A domain-list entry may carry a trailing comment.',
    ],
  },
  {
    from: '1.13.0',
    to: '1.13.1',
    date: '28 July 2026',
    title: 'Domain lists, by name',
    notes: [
      'The second list format is called a domain list everywhere and documented properly, instead of being described two different ways two inches apart.',
    ],
  },
  {
    from: '1.12.0',
    date: '28 July 2026',
    title: 'Support link',
    notes: [
      'A support link at the foot of the sidebar.',
      'The published screenshots are generated from the real interface, and no longer show routable IP addresses.',
    ],
  },
  {
    from: '1.11.0',
    date: '28 July 2026',
    title: 'One surface',
    notes: [
      'An interface pass: text came off the vivid brand colours, where it had been hard to read, and the popup and the options page now read as one piece rather than two designs that met once.',
    ],
  },
  {
    from: '1.10.0',
    to: '1.10.2',
    date: '27-28 July 2026',
    title: 'Route a site that will not load',
    notes: [
      'Sockitt follows the navigation rather than the page already on screen, so you can route a site from the popup while it is still failing to load - which is usually the moment you want to.',
      'The toolbar shows the Sockitt mark instead of a grey circle.',
    ],
  },
  {
    from: '1.9.0',
    date: '27 July 2026',
    title: 'Proxy errors, in one place',
    notes: [
      'Failures get a page of their own: the error code and what it means, which proxy was carrying the traffic, and the log - and they clear themselves once the proxy recovers.',
    ],
  },
  {
    from: '1.8.0',
    to: '1.8.29',
    date: '24-26 July 2026',
    title: 'A two-pane popup, and a safer default',
    notes: [
      'The popup became a two-pane window: switch profiles on one side, manage where the current tab goes on the other - add, retarget, delete or override that site’s rule without leaving the page.',
      'IP address lookups are one opt-in setting, off by default. Until you turn it on, Sockitt contacts nothing on its own but the rule-list URLs you configure.',
      'The exit readout says where the current tab exits, on one fixed line that no longer shifts the popup as it loads.',
      'Security fixes: a proxy that could fail open silently, a rule-list pattern that could hang the parser, and an IPv6 address that slipped past a bypass list.',
    ],
  },
  {
    from: '1.7.0',
    to: '1.7.5',
    date: '24 July 2026',
    title: 'Inspect and test',
    notes: [
      'Route inspector: trace any URL through the real resolver and see which rule fired, the chain it walked, and where it landed.',
      'Connection tests for each proxy, an exit-IP readout, and a separate profile for incognito windows.',
    ],
  },
  {
    from: '1.6.0',
    to: '1.6.6',
    date: '24 July 2026',
    title: 'Credentials and sync, hardened',
    notes: [
      'Proxy authentication survives the service worker being suspended, credentials stay out of synced data, and a device running a different configuration format pauses sync rather than overwriting what is there.',
      'A published privacy policy.',
    ],
  },
  {
    from: '1.5.0',
    to: '1.5.6',
    date: '24 July 2026',
    title: 'More than SOCKS5',
    notes: [
      'HTTP, HTTPS and SOCKS4 proxies alongside SOCKS5, with optional username and password authentication on HTTP(S).',
      'Renamed to Sockitt - Proxy Switcher, since SOCKS5 was no longer the whole story.',
    ],
  },
  {
    from: '1.4.0',
    date: '24 July 2026',
    title: 'Documentation inside the extension',
    notes: ['An in-app docs page, so the manual sits where the settings are.'],
  },
  {
    from: '1.3.0',
    to: '1.3.1',
    date: '24 July 2026',
    title: 'Site rules, and a light theme',
    notes: ['A site rule manager, a light theme, and a redesigned options page.'],
  },
  {
    from: '1.2.0',
    to: '1.2.1',
    date: '24 July 2026',
    title: 'Rules that scale',
    notes: [
      'Rule lists, profiles that point at other profiles, temporary rules, configuration sync, and quick switch.',
      'Fourteen review findings fixed, covering security and a path that could lose synced data.',
    ],
  },
  {
    from: '1.1.0',
    date: '24 July 2026',
    title: 'An identity for every profile',
    notes: ['Initials avatars and an identity panel, so the active profile is recognisable at a glance.'],
  },
  {
    from: '1.0.0',
    date: '24 July 2026',
    title: 'First release',
    notes: ['A SOCKS5 proxy switcher for Chromium, built on Manifest V3.'],
  },
];

/** '1.8.0' → '1.8', so a running 1.8.19 still matches its own entry. */
function seriesOf(version: string): string {
  return version.split('.').slice(0, 2).join('.');
}

function runningVersion(): string {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return '';
  }
}

/**
 * The release history. Reached from the Documentation page rather than the
 * sidebar: it is worth reading once and then not again for a while, which is
 * not worth a permanent seat in the navigation.
 */
export function releasesPanel(onBack: () => void): HTMLElement {
  const running = seriesOf(runningVersion());

  const entry = (r: Release): HTMLElement => {
    const current = running !== '' && seriesOf(r.from) === running;
    return el(
      'article',
      { class: `rel${current ? ' current' : ''}` },
      el(
        'div',
        { class: 'rel-head' },
        el('span', { class: 'rel-ver' }, r.to ? `${r.from} - ${r.to}` : r.from),
        el('span', { class: 'rel-date' }, r.date),
        current ? el('span', { class: 'rel-now' }, 'You are here') : null
      ),
      el('h3', {}, r.title),
      el('ul', { class: 'rel-notes' }, ...r.notes.map((n) => el('li', {}, n)))
    );
  };

  return el(
    'div',
    { class: 'pane docs releases' },
    el(
      'header',
      { class: 'page-head' },
      el(
        'div',
        { class: 'page-head-text' },
        el('h1', { class: 't-title' }, 'Release notes'),
        el('p', { class: 'ink2' }, 'Grouped by release series - a run of patches that shared a theme. Newest first.')
      ),
      el(
        'div',
        { class: 'page-head-acts' },
        el(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: (e: Event) => {
              e.preventDefault();
              onBack();
            },
          },
          'Back to Docs'
        )
      )
    ),
    el('div', { class: 'rel-list-all' }, ...RELEASES.map(entry))
  );
}
