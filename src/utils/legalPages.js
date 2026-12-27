function getLegalPageContent(type) {
  const updated = 'December 2026';
  if (type === 'privacy') {
    return {
      title: 'Privacy Policy | AV — Aesthetic Ventures',
      description: 'Read how AV — Aesthetic Ventures collects, stores, and protects your personal information, order records, and cookie preferences.',
      heading: 'Privacy Policy',
      html: `
        <p class="text-sm text-gray-500 mb-6">Last updated: ${updated}</p>
        <h2>1. Information We Collect</h2>
        <p>AV — Aesthetic Ventures ("AV", "we", "our") collects only the data necessary to operate this e-commerce storefront: your full name, email address, contact number, shipping address, hashed password (using bcrypt), order history, product reviews, and cookie consent choices.</p>
        <h2>2. How We Use Your Data</h2>
        <ul>
          <li>To authenticate your account and maintain your shopping cart and wishlist.</li>
          <li>To process demo orders, generate order tracking numbers, and display your order history.</li>
          <li>To respond to customer support inquiries and GDPR privacy requests.</li>
          <li>To load optional analytics only after you explicitly opt in via our cookie banner.</li>
        </ul>
        <h2>3. Payments &amp; Security</h2>
        <p>Checkout on this platform operates in <strong>Demo Payment Mode</strong> for demonstration purposes. Do not enter real payment card numbers. Passwords are salted and hashed with bcrypt, and sessions use HTTP-only cookies.</p>
        <h2>4. Your Rights &amp; Contact</h2>
        <p>You may request access, export, correction, or deletion of your personal data at any time via our <a href="/gdpr">GDPR / Data Privacy</a> portal or by emailing <strong>privacy@aestheticventures.com</strong>.</p>
      `
    };
  }
  if (type === 'terms') {
    return {
      title: 'Terms & Conditions | AV — Aesthetic Ventures',
      description: 'Review the Terms and Conditions governing use of the AV — Aesthetic Ventures online store, demo checkout, and user accounts.',
      heading: 'Terms & Conditions',
      html: `
        <p class="text-sm text-gray-500 mb-6">Last updated: ${updated}</p>
        <h2>1. Acceptance of Terms</h2>
        <p>By accessing or using AV — Aesthetic Ventures, you agree to these Terms &amp; Conditions. If you do not agree, please discontinue use of the site.</p>
        <h2>2. Demo E-Commerce &amp; Payment Notice</h2>
        <p>AV — Aesthetic Ventures is a full-stack demonstration e-commerce application. All product listings, pricing, coupons, and checkout transactions operate in a simulated <strong>Demo Payment Mode</strong>; no real financial charges are processed and no physical goods are shipped.</p>
        <h2>3. User Accounts</h2>
        <p>You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account. We reserve the right to suspend accounts that violate acceptable use or attempt unauthorized access.</p>
        <h2>4. Intellectual Property &amp; Reviews</h2>
        <p>The AV monogram, brand copy, and original journal articles belong to AV — Aesthetic Ventures. By submitting a product review, you grant us permission to display your review alongside the product.</p>
      `
    };
  }
  if (type === 'cookies') {
    return {
      title: 'Cookie Policy | AV — Aesthetic Ventures',
      description: 'Understand how AV — Aesthetic Ventures uses essential, analytics, and marketing cookies and how you can manage or withdraw consent.',
      heading: 'Cookie Policy',
      html: `
        <p class="text-sm text-gray-500 mb-6">Last updated: ${updated}</p>
        <h2>1. What Are Cookies?</h2>
        <p>Cookies are small text files stored on your browser to preserve session state, security tokens, and your privacy preferences.</p>
        <h2>2. Categories of Cookies We Use</h2>
        <ul>
          <li><strong>Essential Cookies (Always Active):</strong> Used for session authentication (<code>av.sid</code>), CSRF protection, and guest shopping cart persistence.</li>
          <li><strong>Analytics Cookies (Opt-In):</strong> Disabled by default. Activated only if you click "Accept All" or enable Analytics in Cookie Preferences.</li>
          <li><strong>Marketing Cookies (Opt-In):</strong> Disabled by default. Activated only with your explicit consent.</li>
        </ul>
        <h2>3. Managing &amp; Withdrawing Consent</h2>
        <p>You can update or withdraw your cookie consent at any time by clicking the button below.</p>
        <p class="mt-4"><button type="button" onclick="window.AVCookie && window.AVCookie.openModal()" class="px-5 py-2.5 rounded-lg bg-midnight text-white text-sm font-semibold hover:bg-electric-orange transition-colors">Open Cookie Preferences</button></p>
      `
    };
  }
  return {
    title: 'GDPR / Data Privacy | AV — Aesthetic Ventures',
    description: 'Exercise your GDPR data rights at AV — Aesthetic Ventures: export your personal data, request rectification, or submit an account deletion request.',
    heading: 'GDPR & Data Privacy Portal',
    html: `
      <p class="text-sm text-gray-500 mb-6">Last updated: ${updated}</p>
      <h2>Your Data Rights</h2>
      <p>In accordance with data protection principles (including GDPR), you may request access to, export of, correction of, or deletion of your personal information stored in our SQLite database.</p>
      <div class="my-6 p-5 rounded-2xl bg-soft-gray border border-gray-200 not-prose">
        <h3 class="font-display font-bold text-base mb-2">Instant Data Export (Signed-In Users)</h3>
        <p class="text-sm text-gray-600 mb-4">Download a machine-readable JSON copy of your profile, orders, and reviews immediately.</p>
        <a href="/api/privacy/export" class="inline-block px-4 py-2 rounded-lg bg-midnight text-white text-xs font-semibold hover:bg-electric-orange transition-colors">Download My Data (JSON)</a>
      </div>
      <h2>Submit a Privacy Request</h2>
      <form id="gdpr-request-form" class="space-y-4 mt-4 not-prose max-w-xl">
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">Email Address</label>
          <input type="email" name="email" required placeholder="you@example.com" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">Request Type</label>
          <select name="request_type" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm bg-white">
            <option value="access">Data Access Request</option>
            <option value="export">Data Portability / Export</option>
            <option value="rectification">Data Rectification (Correction)</option>
            <option value="deletion">Account &amp; Data Deletion</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">Details (Optional)</label>
          <textarea name="details" rows="3" placeholder="Provide any helpful context..." class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm"></textarea>
        </div>
        <button type="submit" class="px-6 py-2.5 rounded-xl bg-electric-orange hover:bg-electric-orange-hover text-white text-sm font-semibold transition-colors">Submit Privacy Request</button>
      </form>
      <p class="text-xs text-gray-500 mt-6">Privacy Contact: <strong>privacy@aestheticventures.com</strong></p>
    `
  };
}

module.exports = { getLegalPageContent };
