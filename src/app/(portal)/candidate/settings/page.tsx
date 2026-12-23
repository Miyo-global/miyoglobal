import { AccountSettings } from "@/components/portal/Account";
import { pageActor } from "@/server/recruit/web";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  return <AccountSettings actor={await pageActor("candidate")} />;
}
