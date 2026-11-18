import { z } from "zod";

const ThemedValue = z.record(z.string(), z.string());

const NamedToken = z.object({ name: z.string(), value: z.string() });

export const ColorToken = z.object({
  name: z.string(),
  value: z.union([z.string(), ThemedValue]),
});
export type ColorToken = z.infer<typeof ColorToken>;

export const TypeStyle = z.object({
  name: z.string(),
  fontSize: z.string(),
  lineHeight: z.union([z.string(), z.number()]),
  fontWeight: z.union([z.string(), z.number()]),
  letterSpacing: z.string().optional(),
});
export type TypeStyle = z.infer<typeof TypeStyle>;

export const DesignTokens = z.object({
  color: z.object({ tokens: z.array(ColorToken) }),
  type: z.object({
    families: z.record(z.string(), z.string()),
    groups: z.array(z.object({ name: z.string(), styles: z.array(TypeStyle) })),
  }),
  spacing: z.object({ tokens: z.array(NamedToken) }),
  radius: z.object({ tokens: z.array(NamedToken) }),
  shadow: z.object({
    tokens: z.array(z.object({ name: z.string(), value: z.union([z.string(), ThemedValue]) })),
  }),
  size: z.object({ tokens: z.array(NamedToken) }),
  duration: z.object({ tokens: z.array(NamedToken) }),
  easing: z.object({ tokens: z.array(NamedToken) }),
});
export type DesignTokens = z.infer<typeof DesignTokens>;
