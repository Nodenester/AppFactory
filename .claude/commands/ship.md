# Ship App to Stores

Ship an app to Google Play and/or Apple App Store.

## Usage
/ship <AppName> [--platform android|ios|all]

## What this does
1. Takes store-quality screenshots at multiple device sizes
2. Generates optimized App Store / Google Play listing (title, description, keywords)
3. Generates privacy policy
4. Runs EAS build
5. Submits to store(s)

## Steps
1. Read the app's NOTES.md to understand what it does
2. Run `node src/ship.js <AppName>` with the specified platform
3. Monitor build progress
4. Report results
