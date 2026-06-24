const { HandoverRequestSchema } = require('./schema');

function ingest(body) {
  const result = HandoverRequestSchema.safeParse(body);

  if (!result.success) {
    const first = result.error.errors[0];
    const error = new Error(first.message);
    error.code = 'VALIDATION_ERROR';
    error.field = first.path.join('.');
    throw error;
  }

  return result.data;
}

module.exports = { ingest };
