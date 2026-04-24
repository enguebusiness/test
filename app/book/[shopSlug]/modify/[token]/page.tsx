import { ModifyView } from "./ModifyView";

export const dynamic = "force-dynamic";

export default async function ModifyPage({
  params,
}: {
  params: Promise<{ shopSlug: string; token: string }>;
}) {
  const { shopSlug, token } = await params;
  return <ModifyView shopSlug={shopSlug} token={token} />;
}
