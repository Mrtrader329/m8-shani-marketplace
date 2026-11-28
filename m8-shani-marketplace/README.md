# M8 Shani Marketplace — starter project

A responsive M8 Shani community marketplace frontend with Firebase integration points.

## Included
- Responsive public homepage, categories, marketplace product cards and community updates.
- Email/password Firebase Authentication and password reset.
- Seller application submission (pending until admin approval).
- Product listing submission with image upload to Firebase Storage.
- Firestore and Storage security rules.
- Callable Cloud Functions for seller approval, product approval, order creation and order status updates.
- WhatsApp order hand-off after the order is saved by the backend.
- Admin overview for pending seller applications, pending products and recent orders.

## Important status
This is a **starter implementation**, not a live production deployment. Firebase credentials, project setup, initial admin claim, indexes, rules deployment, end-to-end tests and operational policies must be completed in accounts owned by the business owner. Do not advertise it as live until those steps are done.

The four sample listings are shown only in preview mode when Firebase is not configured. Once Firebase is configured, the marketplace reads approved listings from Firestore.

## 1. Create your Firebase project
1. Create a Firebase project in an account you own.
2. Add a Web App and copy its Firebase configuration.
3. Enable Authentication → Email/Password.
4. Create Cloud Firestore.
5. Create a Cloud Storage bucket.
6. Register your production Cloudflare Pages domain in Authentication → Settings → Authorized domains.
7. Replace the placeholder values in `public/app.js` (`firebaseConfig`). Firebase web config is not a secret, but privileged service-account keys must never be placed in frontend files.

## 2. Assign the first admin securely
After creating your own account through the website, obtain that account's Firebase Auth UID from Authentication → Users. From a trusted local Admin SDK environment (never from the browser), assign the custom claim:

```js
await getAuth().setCustomUserClaims('YOUR_AUTH_UID', { admin: true });
```

If you use an existing claims object, preserve any claims you need. Sign out and back in (or refresh the ID token) after setting the claim. Do not hard-code an admin email in frontend JavaScript.

## 3. Install and deploy Firebase backend
Install Node.js 20 and Firebase CLI. From the project root:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
cd functions && npm install && cd ..
firebase deploy --only firestore:rules,storage
firebase deploy --only functions
```

Cloud Functions deployment requires the Firebase Blaze billing plan and a billing account. Review regional availability, quotas and billing before deploying.

## 4. Deploy frontend on Cloudflare Pages
1. Create a GitHub repository in your own account and upload the contents of this project.
2. In Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Select your repository. Framework preset: None. Build command: leave blank. Build output directory: `public`.
4. Deploy. Cloudflare will provide a `*.pages.dev` address.
5. Add that domain to Firebase Authentication authorized domains.

## 5. Firestore indexes
The product catalogue query orders by `createdAt` while filtering `status`. Firestore may prompt you to create a composite index on `products(status, createdAt desc)`. Create it from the link in the Firebase error message or in Firestore → Indexes.

## 6. Security and launch checklist
- Test rules with Firebase Emulator Suite before launch.
- Ensure only your account has the `admin` custom claim.
- Approve sellers only after checking their identity/contact details.
- Confirm image uploads are restricted to approved seller/admin claims and allowed image MIME types.
- Configure App Check for the deployed web app.
- Configure billing alerts and monitor Storage, Functions and Firestore usage.
- Add privacy policy, terms, seller rules, product/refund policy and contact details.
- Add server-side rate limiting/abuse controls before broad public launch.
- Test order creation, stock races, repeated submissions, WhatsApp popup behaviour and delivery status updates.
- Back up Firestore data and keep the source repository under your ownership.

## Known scope limitations to finish before production
- Current UI submits one product per WhatsApp order; multi-item cart and multi-seller checkout are a later enhancement.
- Admin panel is a basic approval/order overview, not a complete analytics, user-ban, product-editing or banner CMS.
- Admin approval functions are implemented, but the UI should be tested against your own Firebase project and custom claims.
- Seller dashboard needs dedicated listing management/edit/delete pages.
- The community-post module is a visual section; create/edit/moderation workflows are not yet implemented.
- Order status update function is present; add notification workflows and delivery-provider integration if required.
- Phone verification, online payments, shipping integrations and automated seller payouts are not included.

## Business configuration to confirm
The current WhatsApp contact is copied from the existing public M8 Shani website: `+92 329 9937680`. Confirm that this is still the correct business number before launch.
