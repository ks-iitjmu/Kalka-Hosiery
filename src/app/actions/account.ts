"use server";

import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { requireUser } from "@/lib/auth";
import { addressSchema, profileSchema } from "@/lib/validation";

export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string>;
};

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

function readAddress(formData: FormData) {
  return {
    label: formData.get("label") || undefined,
    name: formData.get("name"),
    phone: formData.get("phone"),
    line1: formData.get("line1"),
    line2: formData.get("line2") || undefined,
    city: formData.get("city"),
    state: formData.get("state"),
    pincode: formData.get("pincode"),
  };
}

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  // Re-checks the session against the database — the middleware redirect is
  // not an authorization boundary.
  const current = await requireUser();

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the form.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  await connectDB();
  // Email and role are deliberately not updatable here.
  await User.updateOne(
    { _id: current.id },
    { $set: { name: parsed.data.name, phone: parsed.data.phone } },
  );

  revalidatePath("/account");
  return { status: "success", message: "Your details have been saved." };
}

export async function addAddressAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const current = await requireUser();

  const parsed = addressSchema.safeParse(readAddress(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the form.",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  await connectDB();
  const user = await User.findById(current.id).select("addresses");
  if (!user) return { status: "error", message: "Account not found." };

  // The first address saved becomes the default automatically
  const isFirst = user.addresses.length === 0;
  user.addresses.push({ ...parsed.data, isDefault: isFirst } as never);
  await user.save();

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { status: "success", message: "Address saved." };
}

export async function deleteAddressAction(formData: FormData) {
  const current = await requireUser();
  const addressId = String(formData.get("addressId"));

  await connectDB();
  // Scoped by `_id: current.id`, so one customer can never touch another's
  // address book by guessing an id.
  const user = await User.findById(current.id).select("addresses");
  if (!user) return;

  const removed = user.addresses.find((a) => String(a._id) === addressId);
  if (!removed) return;

  const remaining = user.addresses.filter((a) => String(a._id) !== addressId);

  // If the default was deleted, promote whatever is left so checkout always
  // has something preselected.
  if (removed.isDefault && remaining.length > 0) {
    remaining[0].isDefault = true;
  }

  user.addresses = remaining as typeof user.addresses;
  await user.save();
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
}

export async function setDefaultAddressAction(formData: FormData) {
  const current = await requireUser();
  const addressId = String(formData.get("addressId"));

  await connectDB();
  const user = await User.findById(current.id).select("addresses");
  if (!user) return;

  for (const address of user.addresses) {
    address.isDefault = String(address._id) === addressId;
  }

  await user.save();
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
}
