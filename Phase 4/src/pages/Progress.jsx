import { useSearchParams } from "react-router-dom";
import { PageHeader, Tabs } from "../components/ui";
import Training from "./AnalyticsPage";
import Records from "./PRPage";
import Body from "./BodyProgress";
import Streaks from "./AchievementsPage";

const VIEWS = { training: Training, records: Records, body: Body, streaks: Streaks };
export default function Progress() {
  const [params, setParams] = useSearchParams();
  const tab = VIEWS[params.get("tab")] ? params.get("tab") : "training";
  const View = VIEWS[tab];
  return (
    <>
      <PageHeader title="Progress" plate={25} />
      <Tabs label="Progress" value={tab} onChange={(t) => setParams(t === "training" ? {} : { tab: t }, { replace: true })} tabs={[["training", "Training"], ["records", "Records"], ["body", "Body"], ["streaks", "Streaks"]]} />
      <View />
    </>
  );
}
