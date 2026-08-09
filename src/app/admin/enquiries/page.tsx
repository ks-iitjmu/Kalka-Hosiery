import { Mail, Phone, Trash2 } from "lucide-react";
import {
  deleteEnquiryAction,
  setEnquiryStatusAction,
} from "@/app/actions/admin-misc";
import { AdminHeader, EmptyRow, Pill, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Enquiry } from "@/models/Enquiry";
import { formatDate, serialize } from "@/lib/utils";

type Row = {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  status: "new" | "read" | "responded";
  createdAt: string;
};

const NEXT_STATUS = {
  new: { value: "read", label: "Mark read" },
  read: { value: "responded", label: "Mark responded" },
  responded: { value: "new", label: "Reopen" },
} as const;

export default async function AdminEnquiriesPage() {
  await requireAdmin();
  await connectDB();

  const enquiries = serialize(
    await Enquiry.find({}).sort({ createdAt: -1 }).limit(200).lean(),
  ) as unknown as Row[];

  const unread = enquiries.filter((e) => e.status === "new").length;

  return (
    <div>
      <AdminHeader
        title="Enquiries"
        description={
          unread > 0
            ? `${unread} new ${unread === 1 ? "message" : "messages"} waiting for a reply.`
            : "Messages sent through the contact form."
        }
      />

      <Table
        head={["Received", "From", "Message", "Status", ""]}
        minWidth="min-w-200"
      >
        {enquiries.length === 0 && (
          <EmptyRow colSpan={5}>
            No enquiries yet. Messages from the contact form land here.
          </EmptyRow>
        )}

        {enquiries.map((enquiry) => (
          <tr
            key={enquiry._id}
            className={enquiry.status === "new" ? "bg-gold/5" : undefined}
          >
            <td className="whitespace-nowrap px-4 py-3 align-top text-slate">
              {formatDate(enquiry.createdAt)}
            </td>

            <td className="px-4 py-3 align-top">
              <span className="block font-medium text-ivory">
                {enquiry.name}
              </span>
              <a
                href={`tel:${enquiry.phone.replace(/\s/g, "")}`}
                className="mt-1 flex items-center gap-1.5 text-xs text-slate hover:text-gold"
              >
                <Phone className="size-3" />
                {enquiry.phone}
              </a>
              {enquiry.email && (
                <a
                  href={`mailto:${enquiry.email}`}
                  className="mt-1 flex items-center gap-1.5 text-xs text-slate hover:text-gold"
                >
                  <Mail className="size-3" />
                  {enquiry.email}
                </a>
              )}
            </td>

            <td className="max-w-md px-4 py-3 align-top">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate">
                {enquiry.message}
              </p>
            </td>

            <td className="px-4 py-3 align-top">
              {enquiry.status === "new" && <Pill tone="gold">New</Pill>}
              {enquiry.status === "read" && <Pill>Read</Pill>}
              {enquiry.status === "responded" && (
                <Pill tone="green">Responded</Pill>
              )}
            </td>

            <td className="px-4 py-3 align-top">
              <div className="flex items-center justify-end gap-2">
                <form action={setEnquiryStatusAction}>
                  <input type="hidden" name="id" value={enquiry._id} />
                  <input
                    type="hidden"
                    name="status"
                    value={NEXT_STATUS[enquiry.status].value}
                  />
                  <button
                    type="submit"
                    className="whitespace-nowrap border border-line px-3 py-1.5 text-xs text-ivory transition-colors hover:border-gold/50 hover:text-gold"
                  >
                    {NEXT_STATUS[enquiry.status].label}
                  </button>
                </form>

                <form action={deleteEnquiryAction}>
                  <input type="hidden" name="id" value={enquiry._id} />
                  <button
                    type="submit"
                    aria-label="Delete enquiry"
                    className="flex size-8 items-center justify-center text-slate transition-colors hover:text-danger"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </form>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
