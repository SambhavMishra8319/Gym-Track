import { PageHeader } from "../components/ui";
import { APP } from "../config/app";

// Written to match what the code actually does. Update it whenever that changes, and have a
// lawyer review both documents before selling the app.
const DOCS = {
  privacy: {
    title: "Privacy policy",
    sections: [
      ["What we store", "Your email address and, if you add them, your name and photo. The workouts, plans, food, water, body weight, measurements, sleep, mood and notes you enter. If you calculate food targets, also your age, height, sex and activity level."],
      ["Why", "Only to run the app: to show your history and progress, and to keep it in sync between your devices. We don't sell your data, show ads or track you across other apps."],
      ["Where it is kept", "If you have an account, your data is stored with Google Firebase, which processes it on our behalf. A copy stays on your device so the app works offline. If you use the app as a guest, your data never leaves your device. The app keeps its data out of Android cloud backups."],
      ["Barcode lookup", "When you look up a product, its barcode number is sent to Open Food Facts, a public food database. As with any web request, they can see your IP address. Nothing else about you is sent."],
      ["Camera", "Used only if you scan a barcode. The picture is read on your device and is never saved or sent."],
      ["Notifications", "Rest alerts and workout reminders are scheduled on your phone itself. We don't send push messages."],
      ["Emails", "We send account emails only: confirming your address and resetting your password."],
      ["Keeping and deleting it", "We keep your data until you delete it. You can delete single entries in the app, or your account and everything in it under Settings, Delete account. You can export a copy at any time under Settings, Your data."],
      ["Health information", "What you log can say something about your health. We use it only to show it back to you."],
      ["Age", `${APP.name} is for people aged 16 and over. Calorie targets are only calculated from age 18.`],
      ["Contact", `Questions or requests about your data: ${APP.supportEmail}`],
    ],
  },
  deletion: {
    title: "Delete your account",
    sections: [
      ["In the app", "Open Settings, scroll to Account, and tap Delete account. You confirm with your password. It works on the web version too."],
      ["What is deleted", "Your account, and every workout, plan, goal, food log, custom food, body weight, measurement, check-in, setting, name and photo in it. This happens at once and can't be undone."],
      ["What is kept", "Nothing in the app's database. Google Firebase may hold deleted data in its own backup systems for a limited time before it is erased."],
      ["If you can't log in", `Use “Forgot password” first. If that doesn't work, email ${APP.supportEmail} from the address on the account and ask for it to be deleted.`],
      ["Used it as a guest?", "Then we hold nothing about you. In Settings, tap Erase guest data, or uninstall the app."],
    ],
  },
  terms: {
    title: "Terms of use",
    sections: [
      ["Not medical advice", `${APP.name} is a logging tool. Plans, weight suggestions, one-rep max estimates and calorie targets are general information, not medical, dietary or coaching advice. See a doctor before starting to train or changing your diet, especially if you are pregnant, injured, or have a health condition or an eating disorder.`],
      ["Train at your own risk", "Exercise can cause injury. Use weights you can control, use safety equipment, and stop if you feel pain, dizziness or shortness of breath."],
      ["Food data", "Nutrition values are typical estimates or come from the public Open Food Facts database, and can be wrong. Never rely on them for allergies or medical diets. Always check the label."],
      ["Your account", "Keep your password safe. You own what you log. Don't use the app to break the law or to disrupt the service."],
      ["The service", "We work to keep the app available and your data safe, but we can't promise it will always be free of errors. Export your data now and then if it matters to you. Nothing here limits rights you have by law as a consumer."],
      ["Contact", APP.supportEmail],
    ],
  },
};

export default function Legal({ doc }) {
  const { title, sections } = DOCS[doc];
  return (
    <main className="mx-auto max-w-2xl px-5 pb-16" style={{ paddingTop: "calc(var(--top) + 24px)" }}>
      <PageHeader title={title} sub={`${APP.name}. Last updated ${APP.policyDate}.`} back="/" />
      {sections.map(([h, p]) => <section key={h} className="mt-6"><h2 className="text-lg font-bold">{h}</h2><p className="mt-1.5 leading-relaxed text-muted">{p}</p></section>)}
    </main>
  );
}
