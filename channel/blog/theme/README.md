# Peel the Stack Blogger theme

A custom theme for https://peelthestack.blogspot.com (blog ID 5779617381103267375). It replaces the
stock "Essential Light" theme with a branded, content-first layout: a sticky navy header, a home page
with the latest post featured above a card grid, a comfortable reading layout for posts and pages, a
sidebar, and a full footer. Light only, mobile first, no JavaScript libraries.

| File | What it is |
|---|---|
| `peelthestack-theme.xml` | The theme. This is the source of truth: paste it into Blogger. |
| `preview.html` | A static mock-up of the theme with real articles. Open it in a browser; switch views with the pill at the bottom right, or open `preview.html?view=home`, `?view=post`, `?view=page` (Contact) or `?view=about`. Add `&clean=1` to hide the switcher. |
| `make_preview.py` | Rebuilds `preview.html` from the theme's CSS and script (copied verbatim) and the articles in `channel/blog/`. Run `python3 channel/blog/theme/make_preview.py` after any theme change. |
| `screenshot-*.png` | Full-page renders of the preview at 1280 px (desktop), 390 px and 360 px (phones), plus the open mobile menu. |

In the preview, the YouTube player shows "Error 153" because YouTube refuses embeds on a `file://`
page. On the blog it plays normally. The preview's comment box is a placeholder; Blogger's real
comment form loads there on the blog.

## Install

1. **Back up first.** Blogger > Theme > the ▾ arrow next to "Customize" > **Backup** > Download. Keep
   that `.xml`; it restores the old theme in one step (Theme > ▾ > Restore).
2. Blogger > Theme > ▾ > **Edit HTML**.
3. Click inside the editor, select everything (Ctrl/Cmd + A) and delete it.
4. Paste the whole of `peelthestack-theme.xml` and click **Save** (the disk icon).
5. Blogger may say that some widgets will be deleted (the old theme's `FeaturedPost1`, `BlogSearch1`,
   `Profile1`, `AdSense1`/`AdSense2`, and an old contact form if it had a different ID). Click
   **Delete widgets**: this theme replaces each of them (its own featured post, a search box in the
   sidebar, a brand byline, Auto ads, and `ContactForm1`).
6. Check the blog on a phone and on a computer (home, one article, the Contact page).

Do **not** use "Customize" (the Theme Designer) afterwards: this theme has no designer variables,
and its colours live in the `:root` block at the top of the CSS.

## After installing: Blogger > Layout

The theme keeps the old widget IDs where they exist, so most settings carry over. Check these:

| Section (Layout) | Widget | What to check |
|---|---|---|
| Logo and blog name | Header1 (Header) | Nothing to set. The header shows the channel avatar, "Peel the Stack" and the tagline from the theme; the blog title in Settings still sets the browser title and search results. |
| Pages menu | PageList1 (Pages) | Make sure Home, About, Contact, Privacy Policy and Disclaimer are ticked, in that order. If the list came back as just "Home", tick the pages again and save. |
| Posts | Blog1 (Blog Posts) | Leave "Show ads between posts" off: AdSense Auto ads places ads. |
| Contact page form | ContactForm1 (Contact Form) | Nothing to set. It appears only on the Contact page (`/p/contact.html`, or any page titled "Contact"), under the page text. Update the Contact page text that says the form is "in the sidebar on desktop, at the bottom on mobile" to "below". |
| Sidebar | HTML1 (About Peel the Stack) | Ships with the About card (avatar, tagline, Subscribe button, the six series playlists, Instagram, Facebook, Hindi channel), written for the theme's styles. Edit it here when a playlist is added. |
| Sidebar | PopularPosts1 (Popular explainers) | 5 posts, thumbnails on, all time. Switch to "Last 30 days" once there is enough traffic. It hides itself while Blogger has no view data. |
| Sidebar | Label1 (Series and topics) | Shows all labels as pills, most used first, with counts. Series labels get their own colours. |
| Sidebar | BlogArchive1 (Archive) | Flat list by month with counts. |
| Footer credits | Attribution1, ReportAbuse1 | Locked Blogger widgets ("Powered by Blogger", "Report abuse"). Nothing to set. |

You can add more gadgets to the Sidebar section (it is the only one that accepts new gadgets); they
are styled as plain cards.

## What each part does

- **Header** (`#site-header`): sticky; it shrinks and casts a shadow once the page scrolls. On phones
  the Pages menu folds into a hamburger (Escape or a tap outside closes it) and the red Subscribe
  button stays visible (icon only below 375 px). Links to
  `https://www.youtube.com/@PeeltheStack?sub_confirmation=1`.
- **Home**: an H1 with the tagline, a short line about the blog, series chips (links to the five
  series labels), then the latest post as a large "Latest" card and the rest as a two-column grid.
  Each card shows series pills (series first), title, a two-line snippet, the date and a reading
  time. Label, search and archive pages use the same grid under a heading.
- **Post page**: breadcrumb (Home › series), pills, title, brand byline, date and reading time, then
  the article. The theme styles the article conventions in `channel/blog/*.html`: the first paragraph
  as a lede, H2/H3 spacing, lists, tables (scroll sideways on phones), blockquotes, the "Key numbers"
  box (the inline-styled `div` the articles use, or any `div class="key-numbers"`), the FAQ (an H2
  "FAQ" followed by `<p><b>Question</b><br>Answer</p>` items become cards), the responsive YouTube
  embed and the Sources list. Below the article: a "Watch the video" call-out (it links to the
  post's embedded or linked YouTube video, or to the channel when there is none), share links (X,
  Facebook, LinkedIn, WhatsApp, copy link), an About box for the brand, "Keep reading" (three posts
  from the same series, topped up with recent posts), newer/older links and Blogger's comments.
- **Static pages** (About, Contact, Privacy Policy, Disclaimer): the same reading layout without
  dates, share links or comments.
- **Sidebar**: search box, About card, Popular explainers, Series and topics, Archive. Below the
  content on phones.
- **Footer**: logo and description, Series, The site (About, Contact, Privacy Policy, Disclaimer),
  Watch and follow (YouTube, YouTube in Hindi, Instagram, Facebook), the Amazon Associates line and
  © 2026 Peel the Stack.
- **404 page**: a short message and a link to the latest posts.

## Ads, speed, accessibility and SEO

- **AdSense**: no ad units are hard-coded and Blog1's inline ads are off; Auto ads places ads. The
  head keeps Blogger's standard rule that loads `adsbygoogle.js` only when ad widgets exist without
  Auto ads.
- **Speed**: one stylesheet in the theme, Inter from Google Fonts (`display=swap`), images with
  `loading="lazy"` and fixed sizes (except the featured image, which loads first), and no libraries.
  The script waits for the browser to be idle before it reads the blog feed for reading times and
  related posts (`/feeds/posts/default?alt=json`, same site).
- **Missing thumbnails**: a YouTube video that is private or scheduled has no thumbnail yet (the
  Nvidia video until it goes public); the theme shows the logo on navy instead of a grey box.
- **Accessibility**: skip link, visible focus rings, `aria-current` on the current page, labelled
  menu button and form fields, alt text on post thumbnails, text colours at AA contrast or better,
  and reduced motion respected.
- **SEO**: Blogger's `all-head-content` writes the canonical link and Open Graph title, description,
  URL and image; the theme adds the meta description (the post's search description, or Blogger's
  snippet), `og:type`, `og:site_name`, Twitter card tags, Article JSON-LD on posts (headline, dates,
  image, Peel the Stack as author and publisher) and Organization + WebSite JSON-LD on the home page
  (with the YouTube, Instagram and Facebook profiles). Give each post a search description
  (post editor > Search description) so it is used instead of the snippet.

## Changing the theme

- Colours, radius, shadows and font are the CSS variables in `:root` at the top of `<b:skin>`.
- Series names live in three places that must match the Blogger labels and `channel/series.json`: the
  home chips and footer list (HTML in the theme), the pill colours (`.pill[data-label='...']` in the
  CSS) and `SERIES` in the script. Add a new series to all three.
- The page links in the footer and the About box assume the current page URLs (`/p/about-peel-stack.html`,
  `/p/contact.html`, `/p/privacy-policy.html`, `/p/disclaimer.html`).
- After editing, check that the XML is well-formed (`python3 -c "import xml.etree.ElementTree as E;
  E.parse('channel/blog/theme/peelthestack-theme.xml')"`), rebuild the preview with
  `make_preview.py`, and look at it at phone and desktop width before pasting into Blogger.
- Headless Chrome clamps `--window-size` to about 500 px wide, so a 390 px screenshot taken that way
  shows a cropped desktop-width page. Use device emulation (Chrome DevTools, or the DevTools protocol
  `Emulation.setDeviceMetricsOverride`) for phone-width checks.
