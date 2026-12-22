import PosTerminal from "@/components/pos/PosTerminal";
import RoleGate from "@/components/common/roleGate";
import { ROLE_ADMIN, ROLE_KASIR } from "@/lib/roles";

export default function DashboardPage() {
  return (
    <RoleGate roles={[ROLE_ADMIN, ROLE_KASIR]}>
      <PosTerminal />
    </RoleGate>
  );
}
