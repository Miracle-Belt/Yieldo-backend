export function status(data) {
  return {
    ok: true,
    indexerReady: data.indexerReady,
    errors: data.errors,
    intentSignerReady: data.intentSignerReady,
    intentSignerErrors: data.intentSignerErrors,
    timestamp: data.timestamp,
  };
}

export function runResult(result) {
  // Pass through error-shape if model returned it
  if (result?.error) {
    return { error: result.error, ...(result.details ? { details: result.details } : {}) };
  }

  return {
    ok: true,
    job: result.job,
    timestamp: result.timestamp,
  };
}

