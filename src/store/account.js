import { deleteUser, EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, sendEmailVerification, sendPasswordResetEmail, signOut } from "firebase/auth";
import { clearIndexedDbPersistence, collection, deleteDoc, doc, getDocsFromServer, query, terminate, waitForPendingWrites, where, writeBatch } from "firebase/firestore";
import { auth, db, googleProvider } from "../firebase/config";
import { cancelReminders } from "../native";

export const usesPassword = () => Boolean(auth?.currentUser?.providerData.some((p) => p.providerId === "password"));
export const needsEmailConfirmed = () => usesPassword() && !auth.currentUser.emailVerified;
export const sendConfirmation = () => sendEmailVerification(auth.currentUser);
export const sendPasswordLink = () => sendPasswordResetEmail(auth, auth.currentUser.email);

/** Health data shouldn't stay on a shared phone, so the offline copy is wiped and the app restarts clean. */
async function wipeOfflineCopy() {
  try {
    await terminate(db);
    await clearIndexedDbPersistence(db);
  } catch (err) {
    console.warn("The offline copy could not be cleared:", err); // another tab still has it open
  }
  window.location.replace("/login");
}

/** Resolves true when every change has reached the server. */
const allSaved = () =>
  navigator.onLine ? Promise.race([waitForPendingWrites(db).then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 6000))]) : Promise.resolve(false);

/** If something is still waiting to upload, the offline copy is kept so it isn't lost. */
export async function logOut() {
  const saved = await allSaved();
  await cancelReminders();
  await signOut(auth);
  if (saved) await wipeOfflineCopy();
}

/** Confirms identity first, so a failure can never leave a live account with its data half deleted. */
export async function deleteAccount(password) {
  const user = auth.currentUser;
  if (usesPassword()) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  else await reauthenticateWithPopup(user, googleProvider);

  const sources = [
    ...["workouts", "templates", "weights", "bodyMetrics", "mindLogs", "customFoods", "settings"].map((c) => collection(db, "users", user.uid, c)),
    collection(db, "diet_logs", user.uid, "logs"),
    query(collection(db, "goals"), where("uid", "==", user.uid)),
  ];
  for (const source of sources) {
    const { docs } = await getDocsFromServer(source); // throws offline instead of missing data
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  await deleteDoc(doc(db, "users", user.uid));
  localStorage.removeItem(`gymtrack:draft:${user.uid}`);
  await cancelReminders();
  await deleteUser(user);
  await wipeOfflineCopy();
}
