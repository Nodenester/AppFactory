# /scan — Find App Opportunities

Run the opportunity scanner to find promising app niches.

## What to do

1. Ask the user for seed keywords, OR pick from `src/niches.js` categories:
   - productivity, health, finance, education, lifestyle, social, utility, creative, parenting, pets

2. Run the scanner:
   ```bash
   node src/pipeline.js -s "keyword1,keyword2,keyword3" --score-top 20 --deep 5
   ```

3. Read the output JSON from `output/` and present the top opportunities.

4. For each top opportunity, explain:
   - Why it scored high (low difficulty + high traffic + competitor weaknesses)
   - What the pain points are (from negative reviews)
   - What an app in this niche should do differently

5. Save promising ideas to `ideas/` as markdown files using the template below.

## Idea File Template

Save to `ideas/<keyword-slug>.md`:
```markdown
# App Idea: <Name>

## Opportunity
- **Keyword:** <keyword>
- **Score:** <opportunity score>
- **Difficulty:** <x>/10
- **Traffic:** <x>/10

## Why This Works
<Why competitors are weak, what users complain about>

## Competitor Weaknesses
<List from scanner>

## Pain Points (from reviews)
<Top complaints users have>

## Proposed Features
<What our app should do>

## Monetization
<Free with premium? Subscription? One-time purchase?>

## Status
- [ ] Idea documented
- [ ] App created
- [ ] Screens built
- [ ] Backend wired
- [ ] Tested
- [ ] Shipped to Google Play
- [ ] Shipped to App Store
```
