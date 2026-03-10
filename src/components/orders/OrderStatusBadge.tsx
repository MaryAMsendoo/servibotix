import { Badge } from "../ui/Badge";
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS } from "../../lib/constants";
import { OrderStatus } from "../../lib/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const color = ORDER_STATUS_COLORS[status] ?? "default";
  const label = ORDER_STATUS_LABELS[status] ?? status;
  return (
    <Badge variant={color as "success" | "danger" | "warning" | "info" | "brand" | "default"} dot>
      {label}
    </Badge>
  );
}
