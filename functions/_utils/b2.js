async function sha1Hex(input) {
  const bytes =
    input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : input instanceof Uint8Array
      ? input
      : new TextEncoder().encode(String(input));
  const hashBuffer = await crypto.subtle.digest('SHA-1', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function authorizeB2(env) {
  const keyId = String(env.B2_KEY_ID || '').trim();
  const appKey = String(env.B2_APPLICATION_KEY || '').trim();
  const configuredBucket = String(env.B2_BUCKET_NAME || '').trim();

  if (!keyId || !appKey) {
    return { ok: false, error: 'Missing B2_KEY_ID or B2_APPLICATION_KEY in Secrets.' };
  }

  const basic = btoa(`${keyId}:${appKey}`);
  const resp = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
    method: 'GET',
    headers: { Authorization: `Basic ${basic}` },
    signal: AbortSignal.timeout(8000),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    return { ok: false, error: `B2 authorization failed (${resp.status}): ${errText}` };
  }

  const auth = await resp.json();
  const apiUrl = auth.apiUrl;
  const downloadUrl = auth.downloadUrl;
  const authToken = auth.authorizationToken;

  // Use the exact bucket name returned by B2 if key is bucket-scoped, otherwise use configuredBucket
  let bucketId = auth.allowed?.bucketId || '';
  let bucketName = auth.allowed?.bucketName || configuredBucket;

  // If using an all-buckets key, look up bucketId from account
  if (!bucketId && apiUrl && bucketName) {
    const listResp = await fetch(`${apiUrl}/b2api/v2/b2_list_buckets`, {
      method: 'POST',
      headers: {
        Authorization: authToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ accountId: auth.accountId }),
      signal: AbortSignal.timeout(8000),
    });

    if (listResp.ok) {
      const listData = await listResp.json();
      const found = (listData.buckets || []).find(
        (b) => b.bucketName.toLowerCase() === bucketName.toLowerCase()
      );
      if (found) {
        bucketId = found.bucketId;
        bucketName = found.bucketName;
      }
    }
  }

  if (!bucketName) {
    return { ok: false, error: 'B2 bucket name could not be determined. Check B2_BUCKET_NAME in Secrets.' };
  }

  return { ok: true, apiUrl, downloadUrl, authToken, bucketId, bucketName };
}

export async function uploadToBackblazeB2(env, fileBuffer, objectKey, contentType) {
  const authRes = await authorizeB2(env);
  if (!authRes.ok) {
    console.error('B2 auth error on upload:', authRes.error);
    return false;
  }

  if (!authRes.bucketId) {
    console.error('B2 upload error: bucketId could not be resolved');
    return false;
  }

  const urlResp = await fetch(`${authRes.apiUrl}/b2api/v2/b2_get_upload_url`, {
    method: 'POST',
    headers: {
      Authorization: authRes.authToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ bucketId: authRes.bucketId }),
    signal: AbortSignal.timeout(8000),
  });

  if (!urlResp.ok) {
    const err = await urlResp.text().catch(() => '');
    console.error('b2_get_upload_url failed:', err);
    return false;
  }

  const uploadInfo = await urlResp.json();
  if (!uploadInfo.uploadUrl || !uploadInfo.authorizationToken) return false;

  const sha1 = await sha1Hex(fileBuffer);
  const cleanKey = objectKey.replace(/^\/+/, '');
  const encodedKey = cleanKey.split('/').map(encodeURIComponent).join('/');

  const putResp = await fetch(uploadInfo.uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: uploadInfo.authorizationToken,
      'X-Bz-File-Name': encodedKey,
      'Content-Type': contentType || 'b2/x-auto',
      'X-Bz-Content-Sha1': sha1,
    },
    body: fileBuffer,
    signal: AbortSignal.timeout(12000),
  });

  return putResp.ok;
}

export async function fetchFromBackblazeB2(env, objectKey) {
  const authRes = await authorizeB2(env);
  if (!authRes.ok) {
    return { ok: false, status: 500, error: authRes.error };
  }

  const { downloadUrl, authToken, bucketName } = authRes;
  const cleanKey = objectKey.replace(/^\/+/, '');
  const encodedKey = cleanKey.split('/').map(encodeURIComponent).join('/');

  // Download from private bucket using authorized token query param
  const fileUrl = `${downloadUrl}/file/${encodeURIComponent(bucketName)}/${encodedKey}?Authorization=${encodeURIComponent(authToken)}`;

  const resp = await fetch(fileUrl, {
    method: 'GET',
    signal: AbortSignal.timeout(12000),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    return {
      ok: false,
      status: resp.status,
      error: `Backblaze error (${resp.status}): ${errText || 'File not found'}`,
    };
  }

  return {
    ok: true,
    body: resp.body,
    contentType: resp.headers.get('Content-Type') || 'image/jpeg',
  };
}
