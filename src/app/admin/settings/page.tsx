import { AdminHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/queries";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSiteSettings();

  return (
    <div>
      <AdminHeader
        title="Site settings"
        description="Everything written on the storefront. Changes appear on the shop straight away — no deploy needed."
      />
      <SettingsForm settings={settings} />
    </div>
  );
}
