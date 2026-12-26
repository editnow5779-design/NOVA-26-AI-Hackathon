let authHeadersProvider = () => ({
  'x-simulated-ip': '10.24.0.15',
  'x-device-id': 'DEV-GGN-01',
  'x-user-role': 'counsellor',
  'x-user-id': 'usr_c_ananya',
});

let lockoutHandler = () => {};

export function configureApi({ getHeaders, onLockout }) {
  authHeadersProvider = getHeaders;
  lockoutHandler = onLockout;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, skipAuth = false, suppressLockout = false } = options;
  const headers = {
    'Content-Type': 'application/json',
    ...(skipAuth ? {} : authHeadersProvider()),
    ...(options.headers || {}),
  };

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const isSecurityLockout =
      res.status === 403 &&
      data &&
      ['NETWORK_DENIED', 'DEVICE_DENIED', 'DEVICE_REVOKED', 'ROLE_DENIED'].includes(data.code);

    if (isSecurityLockout && !suppressLockout) {
      lockoutHandler(data);
    }

    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.code || 'API_ERROR';
    err.data = data;
    throw err;
  }

  return data;
}
