# Building Glass

Glass is Elastic (Roundcube 1.6 branch) compiled with `src/glass.less` on top, followed by
a post-processing step. You only need this to change the built-in palette.

1. Get `skins/elastic` from the matching Roundcube release
   (`https://github.com/roundcube/roundcubemail`, branch `release-1.6`).
2. Copy `src/glass.less` and `src/glass-embed.less` into `skins/elastic/styles/`.
3. Compile (needs Node.js, `npm install less`):

   ```
   npx lessc skins/elastic/styles/glass.less raw.css
   npx lessc skins/elastic/styles/glass-embed.less styles/embed.css
   ```

4. Post-process the main stylesheet. It rewrites every purple/navy colour to
   `hsl(from var(--g-...) ...)` so the runtime colour settings reach all of Elastic's
   colours, and adds the licence header:

   ```
   python src/postprocess.py raw.css styles/styles.css
   ```

5. Roundcube loads the `.min.css` variants in production, so copy the results:

   ```
   cp styles/styles.css styles/styles.min.css
   cp styles/embed.css styles/embed.min.css
   ```

   (Run `postprocess.py` only on freshly compiled CSS, never on its own output.)
6. Remember to prepend the Glass/Elastic notice comment to `embed.css`/`embed.min.css`.
