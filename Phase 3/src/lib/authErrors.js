const MESSAGES = {
  "auth/invalid-credential": "That email and password don't match an account.",
  // Same wording as an unknown email, so the login screen never reveals who has an account.
  "auth/wrong-password": "That email and password don't match an account.",
  "auth/user-not-found": "That email and password don't match an account.",
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/email-already-in-use": "There's already an account with that email. Log in instead.",
  "auth/weak-password": "Choose a stronger password.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed": "No connection. Check your internet and try again.",
  "auth/popup-closed-by-user": "The Google window was closed before you finished.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
  "auth/operation-not-allowed": "This sign-in method isn't switched on yet.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/requires-recent-login": "For your security, log out, log back in and try again.",
};
export const authMessage = (err) => MESSAGES[err?.code] || "Something went wrong. Please try again.";
/** For someone already logged in who is confirming their own password. */
export const reauthMessage = (err) => (["auth/wrong-password", "auth/invalid-credential"].includes(err?.code) ? "That password isn't right." : authMessage(err));
