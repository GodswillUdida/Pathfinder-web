import { Suspense } from "react";
import { RouteLoading } from "@/components/routing/RouteLoading";
import { OrderDetailPage } from "@/features/learner/components/OrderDetailPage";

type Props = {
  params: Promise<{ id: string }>;
};

async function OrderDetailContent({ params }: Props) {
  const { id } = await params;
  return <OrderDetailPage orderId={id} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<RouteLoading label="Loading order details" />}>
      <OrderDetailContent params={params} />
    </Suspense>
  );
}
