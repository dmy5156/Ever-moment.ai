import { z } from "zod";
export const tone = z.enum(["Regal", "Playful", "Romantic"]);
export const request = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  base: z.number().int().positive(),
  ceremony: z.string().min(1).max(30),
  tone,
});
export const patch = z.strictObject({
  op: z.literal("updatePage"),
  style: z.enum(["lotus", "lunar", "rose"]),
  story: z
    .string()
    .min(1)
    .max(500)
    .regex(/^[^<>]*$/),
  requiresReview: z.literal(true),
});
export interface Planner {
  plan(input: z.infer<typeof tone>): Promise<z.infer<typeof patch>>;
}
export const mock: Planner = {
  async plan(t) {
    const [style, story] = {
      Regal: [
        "lotus",
        "With full hearts, we invite you to share in this celebration. Your presence would be our greatest honour.",
      ],
      Playful: [
        "lunar",
        "Bring your brightest smile and your favourite dance moves. Let’s make a memory together!",
      ],
      Romantic: [
        "rose",
        "Some moments stay with us forever. We would love to share this one with you.",
      ],
    }[t];
    return patch.parse({
      op: "updatePage",
      style,
      story,
      requiresReview: true,
    });
  },
};
