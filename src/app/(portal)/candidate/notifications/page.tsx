import { Notifications } from "@/components/portal/Account";
import { pageActor } from "@/server/recruit/web";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  return <Notifications actor={await pageActor("candidate")} />;
}
