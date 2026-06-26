// pull a readable message out of an RTK Query error (prefers validation details)
export function getErrorMessage(error, fallback = 'Something went wrong') {
  if (!error) return fallback;
  const data = error.data || error.error || error;
  if (typeof data === 'string') return data;
  if (Array.isArray(data?.details) && data.details.length) {
    return data.details.map((d) => d.message).join(', ');
  }
  return data?.message || error?.message || fallback;
}

export default getErrorMessage;
