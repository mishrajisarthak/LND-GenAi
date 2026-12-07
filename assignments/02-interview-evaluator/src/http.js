import { z } from 'zod';

export const nonBlank = z.string().trim().min(1);
export const chatRequest = z.object({ prompt: nonBlank });

export function post(app, path, schema, answer) {
  app.post(path, async (req, res) => {
    const input = schema.safeParse(req.body);
    if (!input.success) {
      const fields = [...new Set(input.error.issues.map((issue) => issue.path.join('.') || 'body'))];
      return res.status(400).json({ error: `Invalid or missing fields: ${fields.join(', ')}.` });
    }

    try {
      const response = (await answer(input.data))?.trim();
      if (!response) throw new Error('Empty upstream answer');
      return res.json({ response });
    } catch (error) {
      // Provider errors may include request details or credentials.
      console.error(`[upstream] ${path}: ${error?.name ?? 'Error'}`);
      return res.status(502).json({ error: 'The AI service could not complete this request.' });
    }
  });
}
