import { z } from 'zod';

export const createSingleDocumentSchema = () =>
  z.object({
    id: z.number().nullable(),
    key: z.string(),
    is_fixed: z.boolean(),
    doc_title: z.string(),
    document: z.string().nullable(),
    signed_at: z.string().nullable(),
    uploaded_by: z.string().nullable().optional(),
  });

export const createDocumentSchema = () => z.record(z.string(), createSingleDocumentSchema());

export type SingleDocumentFormData = z.infer<ReturnType<typeof createSingleDocumentSchema>>;
export type DocumentFormData = z.infer<ReturnType<typeof createDocumentSchema>>;
