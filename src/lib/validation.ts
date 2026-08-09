import { z } from "zod";

/**
 * Shared schemas. The same object validates the form in the browser and the
 * payload on the server — the server-side parse is the one that counts.
 */

const phone = z
  .string()
  .trim()
  .min(10, "Enter a valid phone number")
  .max(20, "Enter a valid phone number")
  .regex(/^[\d+\-\s()]+$/, "Enter a valid phone number");

/**
 * Length over composition rules. Forcing a symbol and a digit pushes people
 * towards "Password1!" — a long passphrase is stronger and easier to remember.
 */
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(200, "That password is too long");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  phone: phone.optional().or(z.literal("").transform(() => undefined)),
  password,
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password"),
});

export const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email").trim().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password,
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  phone: phone.optional().or(z.literal("").transform(() => undefined)),
});

export const addressSchema = z.object({
  label: z.string().trim().max(40).optional(),
  name: z.string().trim().min(2, "Enter the recipient's name").max(100),
  phone,
  line1: z.string().trim().min(5, "Enter the street address").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "Enter the city").max(80),
  state: z.string().trim().min(2, "Enter the state").max(80),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a 6-digit PIN code"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type AddressInput = z.infer<typeof addressSchema>;

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  phone,
  email: z
    .union([z.email("Enter a valid email"), z.literal("")])
    .optional()
    .transform((value) => value || undefined),
  message: z
    .string()
    .trim()
    .min(10, "Please tell us a little more")
    .max(2000, "That is a bit too long — please shorten it"),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;
