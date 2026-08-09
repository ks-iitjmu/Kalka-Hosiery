"use server";

import { connectDB } from "@/lib/db";
import { Enquiry } from "@/models/Enquiry";
import { enquirySchema } from "@/lib/validation";

export type EnquiryState = {
  status: "idle" | "success" | "error";
  message?: string;
  /** Field-level errors keyed by input name, for inline display. */
  errors?: Record<string, string>;
};

export async function submitEnquiry(
  _prev: EnquiryState,
  formData: FormData,
): Promise<EnquiryState> {
  // Validate on the server regardless of what the browser already checked —
  // the client-side pass is a convenience, this one is the boundary.
  const parsed = enquirySchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    message: formData.get("message"),
  });

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      errors[field] ??= issue.message;
    }
    return { status: "error", message: "Please check the form.", errors };
  }

  try {
    await connectDB();
    await Enquiry.create(parsed.data);
  } catch (error) {
    console.error("[submitEnquiry]", error);
    return {
      status: "error",
      message: "Something went wrong. Please call us instead.",
    };
  }

  return {
    status: "success",
    message: "Thank you — we have your message and will call you back shortly.",
  };
}
