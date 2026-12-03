import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { RecentActivity } from "@/components/dashboard/RecentActivity";

export default function AgentDashboardPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <DashboardStats />
      <RecentActivity />
    </div>
  );
}
