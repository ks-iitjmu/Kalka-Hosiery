import { AdminHeader, EmptyRow, Pill, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { formatDate, serialize } from "@/lib/utils";

type Row = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "customer" | "admin";
  addresses: { city: string; state: string }[];
  createdAt: string;
};

export default async function AdminCustomersPage() {
  await requireAdmin();
  await connectDB();

  // `passwordHash` and `resetToken` are `select: false`, so they can't leak
  // into this list even by accident.
  const customers = serialize(
    await User.find({})
      .sort({ createdAt: -1 })
      .limit(500)
      .select("name email phone role addresses createdAt")
      .lean(),
  ) as unknown as Row[];

  return (
    <div>
      <AdminHeader
        title="Customers"
        description={`${customers.length} registered ${customers.length === 1 ? "account" : "accounts"}.`}
      />

      <Table head={["Joined", "Name", "Contact", "Location", "Role"]}>
        {customers.length === 0 && (
          <EmptyRow colSpan={5}>No accounts have been created yet.</EmptyRow>
        )}

        {customers.map((customer) => {
          const address = customer.addresses[0];

          return (
            <tr key={customer._id}>
              <td className="whitespace-nowrap px-4 py-3 text-slate">
                {formatDate(customer.createdAt)}
              </td>
              <td className="px-4 py-3 font-medium text-ivory">
                {customer.name}
              </td>
              <td className="px-4 py-3">
                <a
                  href={`mailto:${customer.email}`}
                  className="block text-slate hover:text-gold"
                >
                  {customer.email}
                </a>
                {customer.phone && (
                  <a
                    href={`tel:${customer.phone.replace(/\s/g, "")}`}
                    className="block text-xs text-slate hover:text-gold"
                  >
                    {customer.phone}
                  </a>
                )}
              </td>
              <td className="px-4 py-3 text-slate">
                {address ? `${address.city}, ${address.state}` : "—"}
              </td>
              <td className="px-4 py-3">
                {customer.role === "admin" ? (
                  <Pill tone="gold">Admin</Pill>
                ) : (
                  <Pill>Customer</Pill>
                )}
              </td>
            </tr>
          );
        })}
      </Table>

      <p className="mt-6 border border-line bg-surface/40 px-5 py-4 text-sm text-slate">
        Admin access is granted only by the seed script, never through this
        page — so a customer account can never be promoted by mistake.
      </p>
    </div>
  );
}
