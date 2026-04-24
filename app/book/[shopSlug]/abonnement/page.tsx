import { SubscribeView } from "./SubscribeView";

export const dynamic = "force-dynamic";

export default async function AbonnementPage({
  params,
}: {
  params: Promise<{ shopSlug: string }>;
}) {
  const { shopSlug } = await params;
  return <SubscribeView shopSlug={shopSlug} />;
}
