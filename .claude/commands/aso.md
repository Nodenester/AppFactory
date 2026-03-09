# /aso — App Store Optimization

Generate an optimized store listing for an app.

## What to do

1. **Gather context.** Read:
   - `ideas/<app-name>.md` — original opportunity analysis (keywords, competitors, pain points)
   - `apps/<AppName>/NOTES.md` — what the app does, features, screens
   - `apps/<AppName>/screenshots/` — visual reference for feature descriptions

2. **Research competitors.** Use the existing scanner:
   ```bash
   node src/pipeline.js -s "<app keywords>" --score-top 10 --deep 5
   ```
   Look at what top competitors use in their titles, descriptions, and keywords.

3. **Generate the store listing.** Create `apps/<AppName>/store/listing.md` with:

   ```markdown
   # <App Name> — Store Listing

   ## Title (30 chars max)
   <title>

   ## Subtitle (30 chars max, iOS only)
   <subtitle>

   ## Short Description (80 chars max, Google Play)
   <short description>

   ## Full Description (4000 chars max)
   <description with keyword-rich paragraphs, feature bullets, social proof>

   ## Keywords (100 chars max, iOS only, comma-separated)
   <keyword1>,<keyword2>,...

   ## Feature Bullets (5 bullets)
   - <bullet 1>
   - <bullet 2>
   - <bullet 3>
   - <bullet 4>
   - <bullet 5>

   ## Category
   Primary: <category>
   Secondary: <category>

   ## Screenshots Captions (for store screenshots)
   1. <caption for screenshot 1>
   2. <caption for screenshot 2>
   3. <caption for screenshot 3>
   4. <caption for screenshot 4>
   5. <caption for screenshot 5>
   ```

4. **ASO best practices to follow:**
   - **Title:** Include the #1 keyword naturally. Don't keyword-stuff.
   - **Subtitle/Short desc:** Second most important keyword + value prop.
   - **Description:** First 3 lines are most important (shown before "Read More"). Lead with the main benefit.
   - **Keywords (iOS):** No spaces after commas. Include singular AND plural forms. Don't repeat words from the title.
   - **Bullets:** Start each with a benefit, not a feature name. Use action verbs.
   - **Localization:** Note if the app should be localized for specific markets.

5. **Save the listing** to `apps/<AppName>/store/listing.md`.

6. **Report what was created** and suggest next steps (screenshots, A/B testing, localization).
