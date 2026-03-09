import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';

const DATA_DIR = process.env.DATA_DIR || process.cwd();

/**
 * Generate a professional privacy policy HTML file for an app.
 * @param {object} appInfo - { name, description, dataCollected, contactEmail }
 * @returns {string} HTML string
 */
export function generatePrivacyPolicy(appInfo) {
  const { name, description, dataCollected = [], contactEmail = 'support@appfactory.dev' } = appInfo;
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const dataItems = dataCollected.length > 0
    ? dataCollected.map(d => `<li>${escapeHtml(d)}</li>`).join('\n            ')
    : '<li>No personal data is collected</li>';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Privacy Policy - ${escapeHtml(name)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.7;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
      background: #fafafa;
    }
    h1 { font-size: 2rem; margin-bottom: 0.5rem; color: #111; }
    h2 { font-size: 1.3rem; margin-top: 2rem; margin-bottom: 0.75rem; color: #222; }
    p { margin-bottom: 1rem; }
    ul { margin-bottom: 1rem; padding-left: 1.5rem; }
    li { margin-bottom: 0.5rem; }
    .date { color: #666; font-size: 0.9rem; margin-bottom: 2rem; }
    .contact { background: #f0f0f0; padding: 1rem; border-radius: 8px; margin-top: 2rem; }
    a { color: #0066cc; }
  </style>
</head>
<body>
  <h1>Privacy Policy</h1>
  <p class="date">Last updated: ${date}</p>
  <p>${escapeHtml(name)} ("we", "our", or "us") operates the ${escapeHtml(name)} mobile application (the "App"). ${escapeHtml(description)}</p>

  <h2>1. Information We Collect</h2>
  <p>We may collect the following types of information:</p>
  <ul>
    ${dataItems}
  </ul>

  <h2>2. How We Use Your Information</h2>
  <p>We use the information we collect to:</p>
  <ul>
    <li>Provide and maintain the App</li>
    <li>Improve and personalize your experience</li>
    <li>Send you notifications related to the App (if enabled)</li>
    <li>Analyze usage patterns to improve our service</li>
    <li>Process transactions and manage subscriptions</li>
  </ul>

  <h2>3. Data Storage and Security</h2>
  <p>Your data is stored securely using industry-standard encryption. We use Supabase as our backend infrastructure provider, which employs enterprise-grade security measures including:</p>
  <ul>
    <li>Encryption at rest and in transit (TLS 1.2+)</li>
    <li>Row-level security policies on all database tables</li>
    <li>Regular security audits and updates</li>
  </ul>

  <h2>4. Third-Party Services</h2>
  <p>We use the following third-party services that may collect information:</p>
  <ul>
    <li><strong>Supabase</strong> — Backend infrastructure, database, and authentication. <a href="https://supabase.com/privacy">Supabase Privacy Policy</a></li>
    <li><strong>RevenueCat</strong> — In-app purchase and subscription management. <a href="https://www.revenuecat.com/privacy">RevenueCat Privacy Policy</a></li>
    <li><strong>Google AdMob</strong> — Advertising (if applicable). <a href="https://policies.google.com/privacy">Google Privacy Policy</a></li>
    <li><strong>Expo</strong> — Push notifications and over-the-air updates. <a href="https://expo.dev/privacy">Expo Privacy Policy</a></li>
  </ul>

  <h2>5. Your Rights</h2>
  <p>You have the right to:</p>
  <ul>
    <li>Access your personal data</li>
    <li>Request correction of inaccurate data</li>
    <li>Request deletion of your data</li>
    <li>Opt out of marketing communications</li>
    <li>Export your data in a portable format</li>
  </ul>
  <p>To exercise any of these rights, please contact us at the email below.</p>

  <h2>6. Data Retention</h2>
  <p>We retain your data for as long as your account is active or as needed to provide you services. You can delete your account at any time, which will remove your personal data from our systems within 30 days.</p>

  <h2>7. Children's Privacy</h2>
  <p>The App is not intended for children under 13. We do not knowingly collect personal information from children under 13. If you are a parent or guardian and believe your child has provided us with personal information, please contact us.</p>

  <h2>8. Changes to This Policy</h2>
  <p>We may update this privacy policy from time to time. We will notify you of any changes by posting the new privacy policy in the App and updating the "Last updated" date.</p>

  <div class="contact">
    <h2>9. Contact Us</h2>
    <p>If you have any questions about this privacy policy, please contact us at:</p>
    <p><a href="mailto:${escapeHtml(contactEmail)}">${escapeHtml(contactEmail)}</a></p>
  </div>
</body>
</html>`;

  // Write to app directory
  const appDir = resolve(join(DATA_DIR, 'apps', name));
  if (existsSync(appDir)) {
    const outputPath = join(appDir, 'privacy-policy.html');
    writeFileSync(outputPath, html);
    console.log(`Privacy policy written to ${outputPath}`);
  }

  return html;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// CLI entry point
const args = process.argv.slice(2);
if (args.length > 0) {
  const appName = args[0];
  generatePrivacyPolicy({
    name: appName,
    description: `${appName} helps you stay organized and productive.`,
    dataCollected: ['email', 'usage data', 'device info'],
    contactEmail: 'support@appfactory.dev'
  });
}
