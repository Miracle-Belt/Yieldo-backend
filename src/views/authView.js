export function siweStart(data) {
  return {
    message: data.message,
    nonce: data.nonce,
  };
}

export function siweVerify(result) {
  if (result?.error) {
    return { error: result.error };
  }

  return {
    token: result.token,
    address: result.address,
    kolId: result.kolId,
  };
}

