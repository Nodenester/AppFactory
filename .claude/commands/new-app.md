# /new-app — Create a New App

Create a new app from the template with a Supabase backend.

## What to do

1. **Get the app concept.** Either:
   - User provides it directly
   - Pick from `ideas/` directory (check for documented ideas)
   - Run `/scan` first to find one

2. **Design the schema.** Write a SQL file to `schemas/<app-name>.sql` with:
   - Tables for the app's data
   - RLS policies (users only see their own data)
   - Triggers for computed fields
   - Keep it simple — start with the minimum tables needed

3. **Create the app:**
   ```bash
   node src/create-app.js <AppName> --schema schemas/<app-name>.sql
   ```
   This copies the template, creates a Supabase project, gets keys, runs template schemas (analytics + feedback + push-tokens), then your app schema.

4. **Build the screens.** Edit files in `apps/<AppName>/app/`:
   - Replace the home screen placeholder with actual app UI
   - Add tabs as needed in `app/(tabs)/_layout.tsx`
   - Use NativeWind (Tailwind) for ALL styling — never StyleSheet.create()
   - Use shadcn-style components from `@/components/ui/` (Card, Button, Dialog, Input, Badge, etc.)
   - Use Lucide icons: `import { Home, Check } from "lucide-react-native"`
   - Use Moti for animations: `import { MotiView } from "moti"`
   - Wire up Supabase queries in each screen

5. **Test with the dev loop:**
   ```bash
   cd apps/<AppName> && npx expo start --web --port 8099
   # In parallel:
   node src/dev.js apps/<AppName>
   ```
   Read the screenshots. Fix issues. Run dev.js again. Repeat until it looks right.

6. **Test the auth flow (MANDATORY):**
   ```bash
   # Create a test user via Supabase Admin API first
   node src/test-auth.js apps/<AppName> --email test@<app>.app --password TestPass1234
   ```
   This tests: login → add data → verify all screens → settings. Must pass before shipping.

7. **Update the idea file** in `ideas/` with progress.

## Coding Rules
- KISS — minimal code, no abstractions unless reused 3+ times
- Every screen is a single file in `app/`
- Use `@/lib/supabase` for all data access
- Use `@/lib/useAuth` for auth state
- Use `@/components/ui/*` for UI (Card, Button, Dialog, Input, Badge, Avatar, etc.)
- Use `@/components/Container` for screen wrapper
- Use `cn()` from `@/lib/utils` for conditional classes
- Use Lucide icons, not emoji or text for icons in UI
- Use MotiView for entrance animations (fade-in, slide-up)
- White background, black text, one accent color per app
- Mobile-first — everything should look good at 390x844 (iPhone 14)
