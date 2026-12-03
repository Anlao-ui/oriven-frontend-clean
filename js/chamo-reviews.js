/* CHAMO customer reviews — the ONLY source for reviews on the homepage.
 *
 * Empty on purpose: CHAMO has no verified customer reviews yet. While this
 * list has no approved entry, the #reviews section stays hidden.
 *
 * Add a review only when ALL of this is true:
 *   - it comes from a real customer and was checked (verified: true);
 *   - the customer gave permission to publish it (consent: true), and to show
 *     their name / photo only if `showName` / `photo` are set with that permission;
 *   - it passed moderation (status: 'approved'); 'pending' and 'rejected' never show;
 *   - the text is the customer's own words, unedited apart from typos;
 *   - a rating is included only if the customer actually gave one (1–5).
 * Never invent people, photos, quotes or ratings. Visitor-submitted reviews go
 * through moderation first; nothing is published automatically.
 * At most three approved reviews are shown (newest first).
 *
 * Shape of one entry:
 * {
 *   id: 'r-2027-01-15-1',          // stable id
 *   text: 'The customer’s words.',  // plain text, shown as-is (never HTML)
 *   name: 'First name L.',          // shown only when showName is true
 *   showName: false,
 *   role: 'Shop owner, Utrecht',    // optional, with permission
 *   photo: '/assets/reviews/x.webp',// optional, with permission
 *   rating: 5,                      // optional, only if the customer gave one
 *   date: '2027-01-15',             // when the review was given (YYYY-MM-DD)
 *   verified: true, consent: true, status: 'approved'
 * }
 */
window.CHAMO_REVIEWS = [];
