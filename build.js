#!/usr/bin/env node
/* ==========================================================================
   Vegas Magic Squad — deploy build
   ==========================================================================
   Copies the site into dist/ and nothing else.

   This exists because the project folder is a workspace, not a web root. It
   also holds DESIGN.md, PRODUCT.md, HANDOFF.md, .impeccable/, screenshots of
   another studio's site used as reference, and ~11MB of source images that
   never made it onto the page. Publishing the folder as-is would put all of
   that on a public URL, so the deploy gets an explicit allowlist instead.

   The asset list is not hardcoded — it is read out of index.html, styles.css
   and script.js, so adding an image to the page is enough to ship it and
   this file does not rot. Anything referenced but missing fails the build
   rather than shipping a 404.

   No dependencies. Node 16+.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');

// The pages and the two shared files; every asset below is discovered.
// 404.html is served by Vercel for any unmatched path; it uses root-absolute
// asset paths, which collect() normalises below.
const ENTRIES = ['index.html', 'squad.html', 'kent-axell.html', 'conjuring-and-cocktails.html', 'privacy.html', 'terms.html', '404.html', 'styles.css', 'script.js'];

// Only these get pulled in by reference. Keeps a stray mailto: or #anchor out.
const ASSET_EXT = /\.(?:css|js|mjs|woff2?|ttf|otf|jpe?g|png|webp|avif|gif|svg|ico|webmanifest|mp4|webm)$/i;

/* Every relative path in a src=, href=, poster=, srcset= or url(). Absolute
   URLs, protocol links and bare fragments fall out on the extension test
   below. poster and srcset were missing: the hero video's poster would have
   been left out of dist/, and the portrait hero image only shipped because a
   preload link happened to name it too. For srcset, the first candidate is
   taken (the comma stops the match) - every srcset on this site has one.
   content= is for og:image: the share image is named nowhere else once the
   hero became a video. Meta descriptions never end in an asset extension,
   so they fall out on the extension test like any other prose. */
const REF = /(?:\b(?:src|href|poster|srcset|content)\s*=\s*|url\(\s*)["']?([^"')\s>,]+)/gi;

function isLocal(ref) {
  return ref &&
    !/^[a-z][a-z0-9+.-]*:/i.test(ref) &&   // http:, mailto:, tel:, data:
    !ref.startsWith('//') &&
    !ref.startsWith('#') &&
    // Vercel serves /_vercel/* from its own edge - the analytics script is
    // never a file in this repo, so looking for it on disk fails the build.
    !ref.startsWith('/_vercel/') &&
    ASSET_EXT.test(ref.split(/[?#]/)[0]);
}

function collect() {
  const found = new Set();
  for (const entry of ENTRIES) {
    const file = path.join(ROOT, entry);
    if (!fs.existsSync(file)) {
      throw new Error(`Entry file missing: ${entry}`);
    }
    const text = fs.readFileSync(file, 'utf8');
    let m;
    REF.lastIndex = 0;
    while ((m = REF.exec(text)) !== null) {
      const raw = m[1].split(/[?#]/)[0];
      if (!isLocal(raw)) continue;                 // before normalising: /_vercel/ and // are tested on the raw form
      // "/styles.css" (404.html) and "styles.css" are the same file
      const ref = raw.replace(/^\.?\//, '');
      if (ENTRIES.includes(ref)) continue;        // already copied as an entry
      found.add(ref);
    }
  }
  return [...found].sort();
}

function copy(rel) {
  const from = path.join(ROOT, rel);
  const to = path.join(OUT, rel);
  // A referenced file that is not on disk is a 404 waiting to happen, and a
  // 404 on a font or the stylesheet is not a subtle failure. Stop the build.
  if (!fs.existsSync(from)) {
    throw new Error(`Referenced but missing on disk: ${rel}`);
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  return fs.statSync(from).size;
}

function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  const assets = collect();
  let bytes = 0;
  const heavy = [];

  for (const rel of [...ENTRIES, ...assets]) {
    const size = copy(rel);
    bytes += size;
    if (size > 300 * 1024) heavy.push([rel, size]);
  }

  /* Assets nothing on the site links to, but that still have to be published.
     The confirmation email sends from GoHighLevel and pulls its logo over the
     wire, so that file must exist at a stable public URL even though no page
     references it - the reference scan above would otherwise drop it and the
     logo would silently stop loading in every email sent. */
  /* The share images are named by absolute URL in og:image, which the scan
     skips as external, so they are listed here too. */
  for (const asset of ['images/site/email-logo.png', 'images/site/signature-logo.png',
                       'images/site/og-default.jpg', 'images/site/og-kent-axell.jpg']) {
    if (fs.existsSync(path.join(ROOT, asset))) bytes += copy(asset);
  }

  // Netlify reads _headers and _redirects from the publish root. Vercel does
  // not — its equivalents live in vercel.json. These are still copied so the
  // output works on either host; on Vercel they are simply inert files.
  // sitemap.xml lists every indexable page by its clean canonical URL (privacy
  // and terms are noindex, so they stay out). Bump <lastmod> when a page
  // changes. Keep the file free of comments: Google's sitemap reader failed on
  // one ("Sitemap could not be read") whose text contained tag-like markup.
  for (const extra of ['_headers', '_redirects', 'sitemap.xml']) {
    if (fs.existsSync(path.join(ROOT, extra))) {
      bytes += copy(extra);
    }
  }

  const mb = (bytes / 1024 / 1024).toFixed(2);
  console.log(`built dist/ — ${ENTRIES.length + assets.length} files, ${mb} MB`);

  if (heavy.length) {
    console.log('\nover 300KB, worth a look before this goes on a phone plan:');
    heavy
      .sort((a, b) => b[1] - a[1])
      .forEach(([rel, size]) => {
        console.log(`  ${(size / 1024).toFixed(0).padStart(5)} KB  ${rel}`);
      });
  }
}

try {
  main();
} catch (err) {
  console.error(`\nbuild failed: ${err.message}\n`);
  process.exit(1);
}
