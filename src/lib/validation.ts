import { z } from "zod";
import {
  ACTIVE_MODES,
  CONTACT_VISIBILITIES,
  INTENDED_USES,
  LAND_TYPES,
  PLOT_SIZE_UNITS,
} from "@/db/schema";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Normalizes Bangladesh phone numbers (01XXXXXXXXX / +8801XXXXXXXXX / 8801XXXXXXXXX)
 * as well as international E.164 phone numbers.
 */
export function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-().]/g, "").trim();
  if (/^01[3-9]\d{8}$/.test(cleaned)) {
    return `+88${cleaned}`;
  }
  if (/^8801[3-9]\d{8}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^\+8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return cleaned;
  }
  throw new Error(
    "Enter a valid Bangladesh mobile number (e.g. 01712345678) or international E.164 number."
  );
}

const optionalEmailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? normalizeEmail(v) : undefined));

const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .transform((v, ctx) => {
    if (!v) return undefined;
    try {
      return normalizePhone(v);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err instanceof Error ? err.message : "Invalid phone number.",
      });
      return z.NEVER;
    }
  });

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(80, "Full name must be 80 characters or fewer."),
    email: optionalEmailSchema,
    phone: optionalPhoneSchema,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password must be 128 characters or fewer."),
    // Self-registration only permits buyer_investor or seller; admin_reviewer cannot be self-assigned (AUTH-03 / NFR-04).
    role: z.enum(["buyer_investor", "seller"]).default("buyer_investor"),
    activeMode: z.enum(ACTIVE_MODES).default("buyer"),
    nidNumber: z
      .string()
      .trim()
      .max(30, "NID number is too long.")
      .optional(),
    nidDocumentName: z.string().trim().max(180).optional(),
    nidDocumentMime: z
      .enum(["application/pdf", "image/jpeg", "image/png"])
      .optional(),
    nidDocumentBase64: z.string().optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: "Provide at least an email address or a phone number.",
    path: ["email"],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number."),
  password: z.string().min(1, "Enter your password."),
});

export const profileUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(80, "Full name must be 80 characters or fewer."),
    email: optionalEmailSchema,
    phone: optionalPhoneSchema,
    activeMode: z.enum(ACTIVE_MODES).optional(),
    contactVisibility: z.enum(CONTACT_VISIBILITIES),
    showPhoneInEnquiries: z.boolean(),
    showEmailInEnquiries: z.boolean(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: "Your account must keep at least one email address or phone number.",
    path: ["email"],
  });

export const passwordResetRequestSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your registered email or phone number."),
});

export const passwordResetConfirmSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number."),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Verification code must be 6 digits."),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer."),
});

export const reauthSchema = z.object({
  password: z.string().min(1, "Password is required to re-authenticate."),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password to confirm account deletion."),
  confirmationText: z.literal("DELETE", {
    errorMap: () => ({ message: 'Type "DELETE" to confirm account deletion.' }),
  }),
});

export const buyerRequirementSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters.")
      .max(120, "Title must be 120 characters or fewer."),
    budgetMinBdt: z
      .number()
      .int("Minimum budget must be a whole BDT amount.")
      .nonnegative("Minimum budget cannot be negative.")
      .nullable()
      .optional(),
    budgetMaxBdt: z
      .number()
      .int("Maximum budget must be a whole BDT amount.")
      .positive("Maximum budget must be greater than 0 BDT."),
    budgetToleranceEnabled: z.boolean().default(false),
    budgetTolerancePct: z
      .number()
      .int()
      .min(0, "Tolerance cannot be negative.")
      .max(25, "Budget tolerance cannot exceed 25%.")
      .default(0),
    preferredAreas: z
      .array(z.string().trim().min(1).max(100))
      .min(1, "Select at least one preferred Dhaka area.")
      .max(10, "Select up to 10 preferred areas."),
    plotSizeMin: z.number().positive("Minimum plot size must be greater than 0."),
    plotSizeMax: z.number().positive("Maximum plot size must be greater than 0."),
    plotSizeUnit: z.enum(PLOT_SIZE_UNITS),
    landType: z.enum(LAND_TYPES),
    intendedUse: z.enum(INTENDED_USES),
    roadAccessRequired: z.boolean().default(false),
    minRoadWidthFt: z
      .number()
      .int()
      .min(4, "Minimum road width must be at least 4 ft.")
      .max(300, "Maximum road width is 300 ft.")
      .nullable()
      .optional(),
    maxDistanceToTransportKm: z
      .number()
      .min(0.1, "Minimum distance is 0.1 km.")
      .max(50, "Maximum distance is 50 km.")
      .nullable()
      .optional(),
    notes: z
      .string()
      .trim()
      .max(1000, "Notes must be 1000 characters or fewer.")
      .nullable()
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (d) => d.budgetMinBdt == null || d.budgetMinBdt <= d.budgetMaxBdt,
    {
      message: "Minimum budget cannot exceed maximum budget.",
      path: ["budgetMinBdt"],
    }
  )
  .refine((d) => d.plotSizeMin <= d.plotSizeMax, {
    message: "Minimum plot size cannot exceed maximum plot size.",
    path: ["plotSizeMin"],
  });

export function parseIdentifier(raw: string): {
  kind: "email" | "phone";
  value: string;
} {
  const trimmed = raw.trim();
  if (trimmed.includes("@")) {
    return { kind: "email", value: normalizeEmail(trimmed) };
  }
  return { kind: "phone", value: normalizePhone(trimmed) };
}
